import { expect, test } from 'vitest';
import { randomUUID } from 'node:crypto';
import { responsesTransport } from '../../tools/workflow/responses.ts';
import type { ReviewRequest } from '../../tools/workflow/independent-review.ts';

const model = 'review-2026-01-01';
const request = {model, instructions:'Review only', input:'test', max_output_tokens:640, store:false,
  text:{format:{strict:true}}, tools:['never forward']} as unknown as ReviewRequest;
test('the independent review transport fixes the destination and the scope of each call',async()=>{
  const signal = new AbortController().signal;
  const id = randomUUID();
  const post=responsesTransport('proj_unit','fixture',model,async(url,init)=>{
    expect(url).toBe('https://api.openai.com/v1/responses');
    expect(init?.redirect).toBe('error');
    expect(init?.headers).toMatchObject({'OpenAI-Project':'proj_unit','X-Client-Request-Id':id});
    expect(init?.signal).toBe(signal);
    const body=JSON.parse(String(init?.body));
    expect(body).not.toHaveProperty('tools');
    expect(body).toMatchObject({model,store:false});
    return Response.json({id:'resp_fixture'});
  });
  expect(await post(request,id,signal)).toEqual({id:'resp_fixture'});
  await expect(post({...request,model:'other'},id,signal)).rejects.toThrow();
  expect(()=>responsesTransport('proj_unit','fixture','alias')).toThrow();
  expect(()=>responsesTransport('proj_unit','',model)).toThrow();
});
test('an ambiguous response cannot initiate an automatic retry',async()=>{
  let attempts=0;
  const post=responsesTransport('proj_unit','fixture',model,async()=>{
    attempts++;
    return new Response('unavailable',{status:503});
  });
  await expect(post(request,randomUUID(),new AbortController().signal)).rejects.toThrow('Reconcile');
  expect(attempts).toBe(1);
});
