const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const axios = require('axios');
const express = require('express');

test('the timeline proxy only stops fallback on a confirmed shutdown', async t => {
    let timeline;
    t.mock.method(require('dotenv'), 'config', () => ({}));
    t.mock.method(express.application, 'listen', () => {});
    const getRoute = express.application.get;
    t.mock.method(express.application, 'get', function (route, ...handlers) {
        if (route === '/api/twitter/timeline/:username') timeline = handlers[0];
        return getRoute.call(this, route, ...handlers);
    });
    const old = process.env.TWITTERAPIIO_API_KEY;
    process.env.TWITTERAPIIO_API_KEY = 'test';
    t.after(() => {
        if (old === undefined) delete process.env.TWITTERAPIIO_API_KEY;
        else process.env.TWITTERAPIIO_API_KEY = old;
    });
    require('../server');
    const req = { params: { username: 'test' }, query: {} };
    const res = { status(code) { this.code = code; return this; }, json(data) { this.data = data; } };
    let code = 'service_discontinued';
    const get = t.mock.method(axios, 'get', async () => {
        throw Object.assign(new Error('Gone'), { response: { status: 410, data: { code } } });
    });
    await timeline(req, res);
    assert.equal(get.mock.callCount(), 1);
    assert.equal(res.code, 410);
    assert.equal(res.data.details.code, code);
    code = 'endpoint_removed';
    await timeline(req, res);
    assert.equal(get.mock.callCount(), 4);
});

test('a shutdown cancels refresh without replacing the last snapshot', async () => {
    const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
    const saved = new Map([['previousTweets', 'cached']]);
    let calls = 0;
    let cancelled;
    const elements = {};
    const page = vm.createContext({
        window: { location: { origin: 'http://localhost' } },
        document: {
            addEventListener() {},
            getElementById(id) { return elements[id] ??= { classList: { remove() {} } }; }
        },
        localStorage: { setItem: (key, value) => saved.set(key, value) },
        alert() {},
        clearInterval(id) { cancelled = id; },
        async fetch() {
            calls++;
            return Response.json({ details: { code: 'service_discontinued' } }, { status: 410 });
        }
    });
    vm.runInContext(html.split('<script>')[1].split('</script>')[0], page);
    await vm.runInContext("monitoringInterval = 7; fetchAllTweets(['one', 'two'])", page);
    assert.equal(calls, 1);
    assert.equal(cancelled, 7);
    assert.equal(saved.get('previousTweets'), 'cached');
    assert.match(elements.tweetContainer.textContent, /discontinued/);
});
