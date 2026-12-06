import { pageSlice, pageWindow } from './pagination';

describe('pagination helpers', () => {
  it('shows every page when there are 7 or fewer', () => {
    expect(pageWindow(1, 3)).toEqual([1, 2, 3]);
  });
  it('collapses far pages with ellipsis', () => {
    expect(pageWindow(1, 10)).toEqual([1, 2, 3, 4, null, 10]);
    expect(pageWindow(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
    expect(pageWindow(10, 10)).toEqual([1, null, 7, 8, 9, 10]);
  });
  it('slices a full list by page', () => {
    const rows = Array.from({ length: 26 }, (_, i) => i);
    expect(pageSlice(rows, 2, 20)).toEqual([20, 21, 22, 23, 24, 25]);
    expect(pageSlice(rows, 1, 20)).toHaveLength(20);
  });
});
