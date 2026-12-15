import test from "node:test";
import assert from "node:assert/strict";
import {takeRateLimit,validAudio,validQuizLanguage} from "../server/security";
test("rate limits are separate per user and reset",()=>{const m=new Map();assert.equal(takeRateLimit(m,"a",1,100,1),true);assert.equal(takeRateLimit(m,"a",1,100,2),false);assert.equal(takeRateLimit(m,"b",1,100,2),true);assert.equal(takeRateLimit(m,"a",1,100,101),true);});
test("audio rejects empty, non-audio, oversized and invalid types",()=>{assert.equal(validAudio("","audio/webm"),false);assert.equal(validAudio(Buffer.from("not audio data").toString("base64"),"audio/webm"),false);assert.equal(validAudio("A".repeat(1500004),"audio/webm"),false);assert.equal(validAudio("AAAAAAAAAAAAAAAA","text/html"),false);});
test("WebM header accepted",()=>assert.equal(validAudio(Buffer.from([26,69,223,163,0,0,0,0,0,0,0,0]).toString("base64"),"audio/webm;codecs=opus"),true));
test("language is allowlisted",()=>{assert.equal(validQuizLanguage("te"),true);assert.equal(validQuizLanguage("en"),true);assert.equal(validQuizLanguage("hi"),false);});
