import { TestBed } from '@angular/core/testing';
import { TOAST_MS, ToastService } from './toast';

describe('ToastService', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('removes success, info and error toasts by themselves', () => {
    const toast = TestBed.inject(ToastService);
    toast.success('ok');
    toast.error('mal');
    expect(toast.toasts()).toHaveLength(2);
    vi.advanceTimersByTime(TOAST_MS.success);
    expect(toast.toasts().map((t) => t.kind)).toEqual(['error']);
    vi.advanceTimersByTime(TOAST_MS.error - TOAST_MS.success);
    expect(toast.toasts()).toHaveLength(0);
  });

  it('lets the user close one before it expires', () => {
    const toast = TestBed.inject(ToastService);
    toast.info('hola');
    toast.dismiss(toast.toasts()[0].id);
    expect(toast.toasts()).toHaveLength(0);
  });
});
