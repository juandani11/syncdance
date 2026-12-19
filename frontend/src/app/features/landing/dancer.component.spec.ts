import { TestBed } from '@angular/core/testing';

import { DancerComponent } from './dancer.component';

describe('DancerComponent', () => {
  it('animates from the first frame even if its timestamp predates scheduling', () => {
    const frames: FrameRequestCallback[] = [];
    spyOn(window, 'requestAnimationFrame').and.callFake((callback) => {
      frames.push(callback);
      return frames.length;
    });
    spyOn(window, 'cancelAnimationFrame');
    spyOn(window, 'matchMedia').and.returnValue({ matches: false } as MediaQueryList);

    const fixture = TestBed.createComponent(DancerComponent);
    fixture.detectChanges();
    expect(frames.length).toBe(1);

    const firstFrame = frames[0];
    const beforeScheduling = performance.now() - 50;
    expect(() => firstFrame(beforeScheduling)).not.toThrow();
    expect(frames.length).toBe(2);
    expect(fixture.nativeElement.querySelector('.rating')?.textContent).toContain('PERFECT');

    fixture.destroy();
    expect(window.cancelAnimationFrame).toHaveBeenCalled();
  });
});
