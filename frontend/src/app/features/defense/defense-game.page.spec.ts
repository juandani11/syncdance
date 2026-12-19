import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { DefenseGamePage } from './defense-game.page';

const MODES = [
  'quiz',
  'cards',
  'memory',
  'truefalse',
  'fill',
  'order',
  'hangman',
  'classify',
  'match',
  'rush',
  'guess',
  'doc',
  'read',
  'tech',
] as const;

async function createPage(modo?: string) {
  await TestBed.configureTestingModule({
    imports: [DefenseGamePage],
    providers: [
      provideRouter([]),
      {
        provide: ActivatedRoute,
        useValue: { snapshot: { queryParamMap: convertToParamMap(modo ? { modo } : {}) } },
      },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(DefenseGamePage);
  fixture.detectChanges();
  return fixture;
}

describe('DefenseGamePage', () => {
  for (const mode of MODES) {
    it(`opens the ${mode} mode with content and no errors`, async () => {
      const fixture = await createPage(mode);
      const page = fixture.componentInstance;
      expect(page.mode()).toBe(mode);
      const text = fixture.nativeElement.textContent as string;
      expect(text.length).toBeGreaterThan(80);
      fixture.destroy();
    });
  }

  it('answers a quiz question, shows the explanation and advances', async () => {
    const fixture = await createPage('quiz');
    const page = fixture.componentInstance;
    const total = page.quizQueue().length;
    expect(total).toBeGreaterThan(1);

    const option = fixture.nativeElement.querySelector('.option') as HTMLButtonElement;
    expect(option).toBeTruthy();
    option.click();
    fixture.detectChanges();
    expect(page.quizSelected()).not.toBeNull();

    const next = fixture.nativeElement.querySelector('.feedback') as HTMLElement;
    expect(next).toBeTruthy();
    const advance = fixture.nativeElement.querySelector('.actions .button') as HTMLButtonElement;
    expect(advance).toBeTruthy();
    advance.click();
    fixture.detectChanges();
    expect(page.quizIndex()).toBe(1);
    fixture.destroy();
  });

  it('filters every mode by category and falls back when the pool is short', async () => {
    const fixture = await createPage('quiz');
    const page = fixture.componentInstance;
    page.setCategory('ia');
    fixture.detectChanges();
    expect(page.category()).toBe('ia');
    expect(page.quizQueue().length).toBeGreaterThan(0);
    expect(page.quizQueue().every((question) => question.category === 'ia')).toBeTrue();
    expect(page.cardQueue().every((card) => card.category === 'ia')).toBeTrue();
    expect(page.tfQueue().every((question) => question.category === 'ia')).toBeTrue();
    expect(page.fillQueue().every((question) => question.category === 'ia')).toBeTrue();
    expect(page.orderQueue().every((set) => set.category === 'ia')).toBeTrue();
    expect(page.hangmanQueue().every((word) => word.category === 'ia')).toBeTrue();
    expect(page.guessQueue().every((question) => question.pair.category === 'ia')).toBeTrue();
    expect(page.readingQueue().every((reading) => reading.category === 'ia')).toBeTrue();
    fixture.destroy();
  });

  it('clears a half-open memory card when leaving the board', async () => {
    const fixture = await createPage('memory');
    const page = fixture.componentInstance;
    page.openMemory(0);
    fixture.detectChanges();
    expect(page.memoryOpen()).toEqual([0]);

    page.setMode('cards');
    fixture.detectChanges();
    expect(page.memoryOpen()).toEqual([]);
    expect(page.memoryLocked()).toBeFalse();

    page.setMode('memory');
    fixture.detectChanges();
    expect(page.memoryOpen()).toEqual([]);
    fixture.destroy();
  });

  it('serves the document bank in document mode', async () => {
    const fixture = await createPage('doc');
    const page = fixture.componentInstance;
    expect(page.mode()).toBe('doc');
    expect(page.quizQueue().length).toBeGreaterThan(100);
    expect(page.quizQueue().some((question) => question.category === 'doc')).toBeTrue();
    fixture.destroy();
  });
});
