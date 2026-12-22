import test from 'node:test';
import assert from 'node:assert/strict';
import {parseDeskRoute,formatDeskRoute} from './desk-routes.mjs';
test('workspace routes round-trip sections and navigable content without creating files',()=>{
 for(const r of [{tab:'desk',vault:'default',folder:'all'},{tab:'bank',vault:'default',folder:'all'},{tab:'archive',vault:'v',folder:'all'},{tab:'bank',vault:'v',folder:'cat:learn'},{tab:'bank',vault:'v',folder:'cat:learn',note:'n/1'},{tab:'board',vault:'default',folder:'all',board:'b1'},{tab:'board',vault:'v',folder:'folder one',launcher:true}])assert.deepEqual(parseDeskRoute(formatDeskRoute(r)),r);
 assert.equal(parseDeskRoute('#/somewhere'),null);assert.equal(parseDeskRoute('#/bank/note/%FF'),null);assert.equal(parseDeskRoute(''),null);
});

test('new-tab addresses keep distinct blank tabs',()=>{assert.deepEqual(parseDeskRoute(formatDeskRoute({tab:'bank',launcher:'a/b'})),{tab:'bank',vault:'default',folder:'all',launcher:true,launcherId:'a/b'});});

test('ignore malformed paths and days that overflow the surrounding calendar grid',()=>{
 for(const route of ['#/desk/extra','#/bank/note/x/extra','#/board//canvas'])assert.equal(parseDeskRoute(route),null);
 for(const day of ['0000-01-01','9999-12-31','2025-02-29'])assert.equal(parseDeskRoute('#/desk?day='+day).day,undefined);
});
