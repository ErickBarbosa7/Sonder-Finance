import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LiveUpdates, matchesKinds, onLiveChange } from './live-updates';

const item = (kind: string, at: string) => ({ kind, at });

describe('live updates (spec 039)', () => {
  let live: LiveUpdates;
  beforeEach(() => { live = TestBed.inject(LiveUpdates); live.reset(); });

  it('CA-4: the first load does not publish old notifications', () => {
    live.ingest([item('request_submitted', '2026-12-02T10:00:00Z')]);
    expect(live.change().seq).toBe(0);
  });

  it('CA-1, CA-8: publishes new kinds once per poll and never repeats them', () => {
    live.ingest([item('request_submitted', '2026-12-02T10:00:00Z')]);
    const next = [item('order_accepted', '2026-12-02T10:01:00Z'), item('request_approved', '2026-12-02T10:01:30Z'), item('request_submitted', '2026-12-02T10:00:00Z')];
    live.ingest(next);
    expect(live.change().seq).toBe(1);
    expect([...live.change().kinds].sort()).toEqual(['order_accepted', 'request_approved']);
    live.ingest(next);
    expect(live.change().seq).toBe(1);
  });

  it('matches kinds by prefix', () => {
    expect(matchesKinds(new Set(['order_accepted']), ['order_'])).toBe(true);
    expect(matchesKinds(new Set(['order_accepted']), ['request_'])).toBe(false);
  });

  it('CA-2, CA-3: a screen reloads only for the kinds it listens to', () => {
    let reloads = 0;
    @Component({ template: '' })
    class Screen { constructor() { onLiveChange(['request_'], () => reloads++); } }
    const fixture = TestBed.createComponent(Screen);
    live.ingest([]);
    live.ingest([item('order_accepted', '2026-12-02T11:00:00Z')]);
    fixture.detectChanges(); TestBed.tick();
    expect(reloads).toBe(0);
    live.ingest([item('request_submitted', '2026-12-02T11:01:00Z'), item('request_approved', '2026-12-02T11:01:01Z')]);
    TestBed.tick();
    expect(reloads).toBe(1);
    fixture.destroy();
    live.ingest([item('request_submitted', '2026-12-02T11:02:00Z')]);
    TestBed.tick();
    expect(reloads).toBe(1);
  });
});
