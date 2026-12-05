import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../api/api';
import { VisitedSections } from './visited-sections';

describe('VisitedSections (spec 042 · CA-6, CA-7, CA-10, CA-13)', () => {
  let svc: VisitedSections;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_URL, useValue: '/api' }] });
    svc = TestBed.inject(VisitedSections);
    http = TestBed.inject(HttpTestingController);
  });

  it('loads visited paths for the panel and records a new visit once', () => {
    svc.load('business', 1);
    http.expectOne('/api/me/visited-sections?panel=business').flush({ data: ['/inicio'] });
    expect(svc.ready()).toBe(true);
    expect(svc.visited().has('/inicio')).toBe(true);

    svc.visit('/solicitudes');
    expect(svc.visited().has('/solicitudes')).toBe(true);
    const post = http.expectOne((r) => r.method === 'POST' && r.url === '/api/me/visited-sections');
    expect(post.request.body).toEqual({ panel: 'business', path: '/solicitudes' });
    post.flush(null);

    svc.visit('/solicitudes');
    svc.visit('/inicio');
    http.expectNone((r) => r.method === 'POST');
  });

  it('stays hidden when the API fails', () => {
    svc.load('suppliers', 2);
    http.expectOne('/api/me/visited-sections?panel=suppliers').flush(null, { status: 500, statusText: 'Error' });
    expect(svc.ready()).toBe(false);
    svc.visit('/rfqs');
    http.expectNone((r) => r.method === 'POST');
  });
});
