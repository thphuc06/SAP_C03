// Study tutor backend: a thin streaming proxy to the Claude Messages API.
// The browser runs the agent loop (client tools live in the page); this function
// adds the system prompt, tool definitions and web search, enforces a passcode
// and a monthly spend cap, then streams the model's events back as SSE.
import Anthropic from '@anthropic-ai/sdk';
import { SSMClient, GetParametersCommand } from '@aws-sdk/client-ssm';
import { DynamoDBClient, GetItemCommand, UpdateItemCommand } from '@aws-sdk/client-dynamodb';
import { EXAM_REVIEW, SYSTEM, TOOLS } from './prompt.mjs';

const MODEL = 'claude-sonnet-5-5';
const CAP_USD = Number(process.env.CAP_USD || 50);
const TABLE = process.env.TABLE || 'sapc03-chat';
const P_KEY = process.env.P_KEY || '/sapc03/anthropic-key';
const P_PASS = process.env.P_PASS || '/sapc03/passcode';
// Claude Sonnet 5.5 list prices, USD per token, and per web search.
const PRICE = { in: 2 / 1e6, out: 10 / 1e6, cw: 2.5 / 1e6, cr: 0.1 / 1e6, search: 0.01 };

const ssm = new SSMClient({});
const ddb = new DynamoDBClient({});
let secrets;
async function loadSecrets() {
  if (secrets) return secrets;
  const r = await ssm.send(new GetParametersCommand({ Names: [P_KEY, P_PASS], WithDecryption: true }));
  const v = Object.fromEntries((r.Parameters || []).map(p => [p.Name, p.Value]));
  if (!v[P_KEY] || !v[P_PASS]) throw new Error('Missing SSM parameters');
  secrets = { key: v[P_KEY], pass: v[P_PASS], client: new Anthropic({ apiKey: v[P_KEY], maxRetries: 2 }) };
  return secrets;
}

const month = () => new Date().toISOString().slice(0, 7);
async function spent() {
  const r = await ddb.send(new GetItemCommand({ TableName: TABLE, Key: { pk: { S: `spend#${month()}` } } }));
  return Number(r.Item?.usd?.N || 0);
}
async function addSpend(usd, searches) {
  await ddb.send(new UpdateItemCommand({
    TableName: TABLE, Key: { pk: { S: `spend#${month()}` } },
    UpdateExpression: 'ADD usd :u, calls :one, searches :s',
    ExpressionAttributeValues: { ':u': { N: usd.toFixed(6) }, ':one': { N: '1' }, ':s': { N: String(searches) } },
  }));
}
const cost = u => {
  const s = u?.server_tool_use?.web_search_requests || 0;
  return {
    searches: s,
    usd: (u?.input_tokens || 0) * PRICE.in + (u?.output_tokens || 0) * PRICE.out +
      (u?.cache_creation_input_tokens || 0) * PRICE.cw + (u?.cache_read_input_tokens || 0) * PRICE.cr + s * PRICE.search,
  };
};

const timingSafeEq = (a, b) => {
  if (typeof a !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

// Messages come from the browser; accept only the shapes the page produces.
function checkMessages(m) {
  if (!Array.isArray(m) || !m.length || m.length > 200) return 'messages must be a non-empty array (max 200)';
  for (const x of m) {
    if (!x || !['user', 'assistant'].includes(x.role)) return 'bad role';
    if (!(typeof x.content === 'string' || Array.isArray(x.content))) return 'bad content';
  }
  if (m[0].role !== 'user') return 'first message must be from the user';
  return null;
}

// CORS headers come from the function URL CORS setting (tools/deploy-api.ps1).
// Adding them here as well would send each header twice, and browsers reject that.
const CORS = {};

export const handler = awslambda.streamifyResponse(async (event, out) => {
  const send = (status, obj) => {
    out = awslambda.HttpResponseStream.from(out, { statusCode: status, headers: { ...CORS, 'content-type': 'application/json', 'cache-control': 'no-store' } });
    if (status !== 204) out.write(JSON.stringify(obj));
    out.end();
  };
  try {
    const method = event.requestContext?.http?.method;
    if (method === 'OPTIONS') return send(204, {});
    if (method !== 'POST') return send(405, { error: 'POST only' });
    const { pass, client } = await loadSecrets();
    if (!timingSafeEq(event.headers?.['x-chat-key'], pass)) return send(401, { error: 'Wrong passcode' });
    const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : event.body || '';
    if (raw.length > 1_500_000) return send(413, { error: 'Conversation too long. Start a new chat.' });
    let body;
    try { body = JSON.parse(raw); } catch { return send(400, { error: 'Bad JSON' }); }
    if (!body || typeof body !== 'object') return send(400, { error: 'Bad JSON' });
    if (body.capability === 'exam_review') return send(200, { exam_review: 1 });
    const bad = checkMessages(body.messages);
    if (bad) return send(400, { error: bad });
    const review = body.mode === 'exam_review';
    if (body.mode !== undefined && !review) return send(400, { error: 'Unknown chat mode' });
    if (review && (raw.length > 55_000 || body.messages.length !== 1 || typeof body.messages[0].content !== 'string')) {
      return send(400, { error: 'Exam review requires one short summary.' });
    }
    const used = await spent();
    if (used >= CAP_USD) return send(402, { error: `Monthly budget of $${CAP_USD} reached ($${used.toFixed(2)} used). It resets next month.` });

    out = awslambda.HttpResponseStream.from(out, {
      statusCode: 200,
      headers: { ...CORS, 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no' },
    });
    const emit = obj => out.write(`data: ${JSON.stringify(obj)}\n\n`);

    // Page context (current lesson, date) is already inside the user turns the browser
    // stores, so history stays append-only and the cached prefix never changes.
    const messages = body.messages;
    const options = review
      ? { max_tokens: 1200, system: EXAM_REVIEW }
      : { max_tokens: 32000, thinking: { type: 'adaptive' }, output_config: { effort: 'medium' },
          cache_control: { type: 'ephemeral' }, system: SYSTEM, tools: TOOLS };
    const stream = client.messages.stream({ model: MODEL, ...options, messages });
    for await (const ev of stream) {
      if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') emit({ t: 'text', i: ev.index, d: ev.delta.text });
      else if (ev.type === 'content_block_start') {
        const b = ev.content_block;
        if (b.type === 'server_tool_use' || b.type === 'tool_use') emit({ t: 'tool', i: ev.index, name: b.name });
        else if (b.type === 'web_search_tool_result') emit({ t: 'results', i: ev.index, n: Array.isArray(b.content) ? b.content.length : 0 });
      } else if (ev.type === 'content_block_stop') emit({ t: 'stop', i: ev.index });
    }
    const msg = await stream.finalMessage();
    const c = cost(msg.usage);
    await addSpend(c.usd, c.searches).catch(e => console.error('spend update failed', e));
    emit({ t: 'final', message: { role: 'assistant', content: msg.content }, stop: msg.stop_reason, stop_details: msg.stop_details || null, usd: c.usd, month: used + c.usd, cap: CAP_USD });
    out.end();
  } catch (e) {
    console.error(e);
    const msg = e instanceof Anthropic.APIError ? `Claude API error ${e.status ?? ''}: ${e.message}` : (e.message || 'Server error');
    try {
      // Headers may already be sent; an SSE error event covers both cases for the client.
      out.write(`data: ${JSON.stringify({ t: 'error', error: msg })}\n\n`);
      out.end();
    } catch { /* stream already closed */ }
  }
});
