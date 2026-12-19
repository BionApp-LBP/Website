import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canonicalHttpsOrigin, parseCredentials, readBoundedBody, readToken, toAccountSnapshot } from '../src/lib/bion-web-account-core.ts';
const ok = (data, user) => ({success: 1, error: 0, data, user});
test('HTTPS origin pins auth to one canonical origin', () => {
  assert.equal(canonicalHttpsOrigin('https://bionapp.com'), 'https://bionapp.com');
  for (const origin of ['http://bionapp.com', 'https://bionapp.com/', 'https://bionapp.com/path', 'https://user@bionapp.com', 'null']) assert.equal(canonicalHttpsOrigin(origin), null);
});
test('rejects API errors, malformed tokens, and non-credential requests', () => {
  const token = '987|' + 'X'.repeat(40);
  assert.equal(readToken(ok(token)), token);
  assert.equal(readToken({ ...ok(token), error: 1 }), null);
  assert.equal(readToken(ok('malformed')), null);
  assert.equal(parseCredentials({email: 'alice@example.com', password: []}), null);
  assert.deepEqual(parseCredentials({email:' alice@example.com ', password:' ordinary test '}), { email:'alice@example.com', password:' ordinary test '});
});
test('projects exact balance, allowlisted web tasks, count and code without other account data', () => {
  const tasks = [
    {code:'gift_card_purchase',amount:'300',task_for:'webapp',name:'Untrusted title'},
    {code:'gift_brand_explore',amount:5,task_for:'telegram'},
    {code:'referral',amount:10,task_for:'all'},
    {code:'refer',amount:20,task_for:'webapp'},
    {code:'shop_earn',amount:10,task_for:'all',enabled:'0'},
    {code:'credit_eligibility',amount:100,task_for:'all'},
    {code:'qr_scan_pay',amount:300,task_for:'webapp'},
  ];
  assert.deepEqual(toAccountSnapshot(ok({ points:{ total:'0' }}), ok(tasks), ok({total:4,data:[{email:'must-not-leak@example.test'}]}, {referral_code:'JOIN-1',password:'ignore'})), {
    balance:0, opportunities:[{code:'gift_card_purchase',name:'Buy an eligible gift card',reward:300},{code:'referral',name:'Refer a friend',reward:10}],
    referrals:{count:4,code:'JOIN-1'},
  });
});
test('unverified amounts stay unavailable, not zero; empty confirmed results stay empty', () => {
  assert.deepEqual(toAccountSnapshot(ok({points:null}), null, ok({total:null},{referral_code:'https://unverified.example'})), {
    balance:null, opportunities:null, referrals:{count:null,code:null},
  });
  assert.deepEqual(toAccountSnapshot(ok({points:0}), ok([]), ok({total:0})), {balance:0, opportunities:[],referrals:{count:0,code:null}});
});

test("bounds request bytes without trusting Content-Length", async () => {
  const body = new Request("https://example.test", { method:"POST", body:"éé" });
  assert.equal(await readBoundedBody(body, 3), null);
  const bounded = new Request("https://example.test", { method:"POST", body:"éé" });
  assert.equal(await readBoundedBody(bounded, 4), "éé");
});
