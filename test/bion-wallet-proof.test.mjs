import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Wallet } from 'ethers';
import { sign, validate, parse } from '@tma.js/init-data-node';
import { readChallenge, safeWalletReturn, siweChallenge, verifyWalletProof, walletToken } from '../src/lib/bion-wallet-proof.ts';
const origin = 'https://bionapp.com';
const fixture = wallet => ({
  address: wallet.address.toLowerCase(), chainId:1, nonce:'ABC0123456',
  issuedAt:new Date(Date.now()-1000).toISOString(), expiresAt:new Date(Date.now()+400_000).toISOString(),
});
test('EIP-4361 signs the exact server-reconstructed challenge', async () => {
  const wallet=Wallet.createRandom(), challenge=fixture(wallet);
  const raw = siweChallenge(challenge,origin).prepareMessage();
  assert.ok(raw.includes(challenge.nonce));
  assert.ok(raw.includes(wallet.address));
  const signature=await wallet.signMessage(raw);
  assert.equal(await verifyWalletProof(challenge,origin,signature),true);
  assert.equal(await verifyWalletProof(challenge,'https://other.example',signature),false);
  assert.equal(await verifyWalletProof({...challenge,nonce:'DEF4567890'},origin,signature),false);
  assert.equal(await verifyWalletProof({...challenge,address:Wallet.createRandom().address},origin,signature),false);
  assert.equal(await verifyWalletProof({...challenge,chainId:8453},origin,signature),false);
  assert.equal(await verifyWalletProof({...challenge,expiresAt:new Date(Date.now()-100).toISOString()},origin,signature),false);
});
test('rejects out-of-window, disallowed chain and malformed opaque session', () => {
  const c=fixture(Wallet.createRandom());
  assert.deepEqual(readChallenge(c,[1]),c);
  assert.equal(readChallenge(c,[8453]),null);
  assert.equal(readChallenge({...c,issuedAt:new Date(Date.now()+120_000).toISOString()},[1]),null);
  assert.equal(readChallenge({...c,expiresAt:new Date(Date.now()+900_000).toISOString()},[1]),null);
  assert.equal(walletToken('fe'.repeat(32)),true);
  assert.equal(walletToken('arbitrary-wallet-address'),false);
});
test('Telegram verification rejects changed start_param, wrong signer, expired init data', () => {
  const token='100001:fixture-only-no-account';
  const start='wallet_link_'+'ab'.repeat(24);
  const data={user:{id:12345,first_name:'Fixture'},start_param:start,signature:'fixture'};
  const signed=sign(data,token,new Date());
  validate(signed,token,{expiresIn:480});
  assert.equal(parse(signed).start_param,start);
  const tampered=new URLSearchParams(signed);
  tampered.set("start_param",start+"x");
  assert.throws(() => validate(tampered.toString(),token,{expiresIn:480}));
  assert.throws(() => validate(signed,token+'x',{expiresIn:480}));
  assert.throws(() => validate(sign(data,token,new Date(Date.now()-600_000)),token,{expiresIn:480}));
});
test('wallet return location is constrained to validated shopping routes', () => {
  assert.equal(safeWalletReturn('/app/shopping/31?page=2&q=Shopee+Vietnam&category=24&sort=cashback&cashback=all'),'/app/shopping/31?page=2&q=Shopee+Vietnam&category=24&sort=cashback&cashback=all');
  for (const url of ['//example.com','/app/shopping/0','/app/shopping/1#x','/app/shopping/1?next=//example.com','/app/shopping/1?page=2&page=3','/app/shopping/1?page=21','/app/shopping/1?q=%0A','/app/shopping/1?sort=bogus','/app/shopping/1?cashback=maybe']) assert.equal(safeWalletReturn(url),null,url);
});
