import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

import {
  CATEGORIES,
  CATEGORY_LABELS,
  DefenseCategory,
  FLASHCARDS,
  Flashcard,
  MEMORY_PAIRS,
  MemoryPair,
  QUIZ,
  QuizQuestion,
} from './defense-content';
import {
  FILL_BLANKS,
  FillBlankQuestion,
  FLASHCARDS_MORE,
  MEMORY_MORE,
  ORDER_SETS,
  OrderSet,
  QUIZ_MORE,
  TRUE_FALSE,
  TrueFalseQuestion,
} from './defense-content-extra';
import {
  CLASSIFY_ITEMS,
  ClassifyItem,
  FILL_MORE,
  FLASHCARDS_MORE_2,
  HANGMAN_WORDS,
  HangmanWord,
  MEMORY_MORE_2,
  ORDER_MORE,
  QUIZ_MORE_2,
  TRUE_FALSE_MORE,
} from './defense-content-extra2';
import {
  FILL_REFUERZO,
  FLASHCARDS_REFUERZO,
  MEMORY_REFUERZO,
  ORDER_REFUERZO,
  QUIZ_REFUERZO,
  TRUE_FALSE_REFUERZO,
} from './defense-content-extra3';
import { DOC_QUESTIONS } from './defense-content-doc';
import { DOC_QUESTIONS_2 } from './defense-content-doc2';
import { DOC_QUESTIONS_3 } from './defense-content-doc3';
import { READINGS, Reading, ReadingQuestion } from './defense-content-readings';
import { READINGS_MORE } from './defense-content-readings-more';
import { ORDER_MORE_3 } from './defense-content-order';
import {
  LOCATION_CARDS,
  LOCATION_CLASSIFY,
  LOCATION_DOC,
  LOCATION_FILL,
  LOCATION_MEMORY,
  LOCATION_ORDER,
  LOCATION_QUIZ,
  LOCATION_READINGS,
  LOCATION_TF,
} from './defense-content-code';
import { HANGMAN_MORE_100 } from './defense-content-hangman';
import { TECH_FLOW, TECH_ITEMS, TechDimension, TechItem } from './defense-content-tech';

type Mode =
  | 'quiz'
  | 'cards'
  | 'memory'
  | 'truefalse'
  | 'fill'
  | 'order'
  | 'hangman'
  | 'classify'
  | 'match'
  | 'rush'
  | 'guess'
  | 'doc'
  | 'read'
  | 'tech';
type CategoryFilter = DefenseCategory | 'all';

interface MemoryCard {
  uid: string;
  pairId: string;
  text: string;
  category: DefenseCategory;
}

interface GuessQuestion {
  pair: MemoryPair;
  options: string[];
}

interface TechQuestion {
  item: TechItem;
  dimension: TechDimension;
  prompt: string;
  options: string[];
  answer: string;
}

const MEMORY_PAIRS_PER_ROUND = 8;

@Component({
  selector: 'sd-defense-game',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './defense-game.page.html',
  styleUrl: './defense-game.page.scss',
})
export class DefenseGamePage implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);

  readonly mode = signal<Mode>('quiz');
  readonly category = signal<CategoryFilter>('all');
  readonly categories = CATEGORIES;
  readonly filters: { id: CategoryFilter; label: string }[] = [
    { id: 'all', label: 'Todos' },
    ...CATEGORIES.map((category) => ({ id: category.id, label: category.label })),
  ];

  // --- Quiz -----------------------------------------------------------------

  readonly quizQueue = signal<QuizQuestion[]>([]);
  readonly quizIndex = signal(0);
  readonly quizSelected = signal<number | null>(null);
  readonly quizCorrect = signal(0);
  readonly quizWrong = signal<QuizQuestion[]>([]);
  readonly quizFinished = signal(false);
  readonly quizStreak = signal(0);
  readonly quizBestStreak = signal(0);

  readonly currentQuestion = computed(() => this.quizQueue()[this.quizIndex()] ?? null);
  readonly quizProgress = computed(() =>
    this.quizQueue().length ? ((this.quizIndex() + 1) / this.quizQueue().length) * 100 : 0,
  );
  readonly quizLast = computed(() => this.quizIndex() === this.quizQueue().length - 1);
  readonly quizCorrectNow = computed(() => {
    const question = this.currentQuestion();
    const selected = this.quizSelected();
    return question !== null && selected !== null && question.options[selected] === question.answer;
  });

  // --- Flashcards -----------------------------------------------------------

  readonly cardQueue = signal<Flashcard[]>([]);
  readonly cardIndex = signal(0);
  readonly cardFlipped = signal(false);
  readonly cardKnown = signal(0);
  readonly cardReview = signal<Flashcard[]>([]);
  readonly cardFinished = signal(false);

  readonly currentCard = computed(() => this.cardQueue()[this.cardIndex()] ?? null);
  readonly cardProgress = computed(() =>
    this.cardQueue().length ? ((this.cardIndex() + 1) / this.cardQueue().length) * 100 : 0,
  );

  // --- Memory ---------------------------------------------------------------

  readonly memoryCards = signal<MemoryCard[]>([]);
  readonly memoryOpen = signal<number[]>([]);
  readonly memoryMatched = signal<string[]>([]);
  readonly memoryMoves = signal(0);
  readonly memorySeconds = signal(0);
  readonly memoryLocked = signal(false);
  readonly memoryFinished = signal(false);

  readonly memoryPairCount = computed(() => this.memoryCards().length / 2);
  readonly memoryProgress = computed(() =>
    this.memoryPairCount() ? (this.memoryMatched().length / this.memoryPairCount()) * 100 : 0,
  );
  readonly memoryClock = computed(() => {
    const seconds = this.memorySeconds();
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  });

  private memoryTimer: number | null = null;
  private memoryCloseTimer: number | null = null;

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.clearMemoryTimers();
      this.stopRushClock();
    });
  }

  ngOnInit(): void {
    const requested = this.route.snapshot.queryParamMap.get('modo');
    if (requested === 'cards') {
      this.mode.set('cards');
      this.startCards();
    } else if (requested === 'memory') {
      this.mode.set('memory');
      this.startMemory();
    } else if (requested === 'truefalse') {
      this.mode.set('truefalse');
      this.startTrueFalse();
    } else if (requested === 'fill') {
      this.mode.set('fill');
      this.startFill();
    } else if (requested === 'order') {
      this.mode.set('order');
      this.startOrder();
    } else if (requested === 'hangman') {
      this.mode.set('hangman');
      this.startHangman();
    } else if (requested === 'classify') {
      this.mode.set('classify');
      this.startClassify();
    } else if (requested === 'match') {
      this.mode.set('match');
      this.startMatch();
    } else if (requested === 'rush') {
      this.mode.set('rush');
      this.startRush();
    } else if (requested === 'guess') {
      this.mode.set('guess');
      this.startGuess();
    } else if (requested === 'doc') {
      this.mode.set('doc');
      this.startQuiz();
    } else if (requested === 'read') {
      this.mode.set('read');
      this.startReadings();
    } else if (requested === 'tech') {
      this.mode.set('tech');
      this.startTech();
    } else {
      this.startQuiz();
    }
  }

  // --- Shared ---------------------------------------------------------------

  setMode(mode: Mode): void {
    if (this.mode() === mode) return;
    if (this.mode() === 'memory' && mode !== 'memory') {
      this.stopMemoryClock();
      if (this.memoryCloseTimer !== null) {
        window.clearTimeout(this.memoryCloseTimer);
        this.memoryCloseTimer = null;
      }
      // Leaving the board puts back any card left face up, so returning to
      // memory always restarts the clock cleanly.
      this.memoryOpen.set([]);
      this.memoryLocked.set(false);
    }
    if (this.mode() === 'rush' && mode !== 'rush') {
      this.stopRushClock();
      this.rushQueue.set([]);
      this.rushFinished.set(false);
    }
    this.mode.set(mode);
    if (mode === 'quiz' || mode === 'doc') this.startQuiz();
    if (mode === 'cards' && !this.cardQueue().length) this.startCards();
    if (mode === 'memory' && !this.memoryCards().length) this.startMemory();
    if (mode === 'truefalse' && !this.tfQueue().length) this.startTrueFalse();
    if (mode === 'fill' && !this.fillQueue().length) this.startFill();
    if (mode === 'order' && !this.orderQueue().length) this.startOrder();
    if (mode === 'hangman' && !this.hangmanQueue().length) this.startHangman();
    if (mode === 'classify' && !this.classifyQueue().length) this.startClassify();
    if (mode === 'match' && !this.matchPairs().length) this.startMatch();
    if (mode === 'rush' && !this.rushQueue().length) this.startRush();
    if (mode === 'guess' && !this.guessQueue().length) this.startGuess();
    if (mode === 'read' && !this.readingQueue().length) this.startReadings();
    if (mode === 'tech' && !this.techQueue().length) this.startTech();
    if (mode !== 'rush') this.stopRushClock();
  }

  setCategory(category: CategoryFilter): void {
    if (this.category() === category) return;
    this.category.set(category);
    this.startQuiz();
    this.startCards();
    this.startMemory();
    this.startTrueFalse();
    this.startFill();
    this.startOrder();
    this.startHangman();
    this.startClassify();
    this.startMatch();
    this.startGuess();
    this.startReadings();
    this.stopRushClock();
    this.rushQueue.set([]);
    this.rushFinished.set(false);
    if (this.mode() === 'rush') this.startRush();
  }

  categoryLabel(category: DefenseCategory): string {
    return CATEGORY_LABELS[category];
  }

  letter(index: number): string {
    return String.fromCharCode(65 + index);
  }

  // --- Quiz -----------------------------------------------------------------

  startQuiz(questions?: QuizQuestion[]): void {
    const pool = questions?.length ? questions : this.quizPool();
    const prepared = pool.map((question) => ({
      ...question,
      options: this.shuffle(question.options),
    }));
    this.quizQueue.set(this.shuffle(prepared));
    this.quizIndex.set(0);
    this.quizSelected.set(null);
    this.quizCorrect.set(0);
    this.quizWrong.set([]);
    this.quizFinished.set(false);
    this.quizStreak.set(0);
    this.quizBestStreak.set(0);
  }

  chooseQuiz(index: number): void {
    if (this.quizSelected() !== null) return;
    const question = this.currentQuestion();
    if (question === null) return;
    this.quizSelected.set(index);
    if (question.options[index] === question.answer) {
      this.quizCorrect.update((value) => value + 1);
      this.quizStreak.update((value) => value + 1);
      this.quizBestStreak.set(Math.max(this.quizBestStreak(), this.quizStreak()));
    } else {
      this.quizWrong.update((list) => [...list, question]);
      this.quizStreak.set(0);
    }
  }

  nextQuiz(): void {
    if (this.quizSelected() === null) return;
    if (this.quizLast()) {
      this.quizFinished.set(true);
      return;
    }
    this.quizIndex.update((index) => index + 1);
    this.quizSelected.set(null);
  }

  reviewWrongQuiz(): void {
    const wrong = [...this.quizWrong()];
    if (wrong.length) this.startQuiz(wrong);
  }

  private quizPool(): QuizQuestion[] {
    if (this.mode() === 'doc')
      return [...DOC_QUESTIONS, ...DOC_QUESTIONS_2, ...DOC_QUESTIONS_3, ...LOCATION_DOC];
    const category = this.category();
    const all = [...QUIZ, ...QUIZ_MORE, ...QUIZ_MORE_2, ...QUIZ_REFUERZO, ...LOCATION_QUIZ];
    return category === 'all' ? all : all.filter((question) => question.category === category);
  }

  // --- Flashcards -----------------------------------------------------------

  startCards(cards?: Flashcard[]): void {
    const pool = cards?.length ? cards : this.cardPool();
    this.cardQueue.set(this.shuffle(pool));
    this.cardIndex.set(0);
    this.cardFlipped.set(false);
    this.cardKnown.set(0);
    this.cardReview.set([]);
    this.cardFinished.set(false);
  }

  flipCard(): void {
    this.cardFlipped.update((value) => !value);
  }

  markCard(known: boolean): void {
    if (!this.cardFlipped()) return;
    const card = this.currentCard();
    if (card === null) return;
    if (known) {
      this.cardKnown.update((value) => value + 1);
    } else {
      this.cardReview.update((list) => [...list, card]);
    }
    if (this.cardIndex() === this.cardQueue().length - 1) {
      this.cardFinished.set(true);
      return;
    }
    this.cardIndex.update((index) => index + 1);
    this.cardFlipped.set(false);
  }

  reviewCards(): void {
    const review = [...this.cardReview()];
    if (review.length) this.startCards(review);
  }

  private cardPool(): Flashcard[] {
    const category = this.category();
    const all = [
      ...FLASHCARDS,
      ...FLASHCARDS_MORE,
      ...FLASHCARDS_MORE_2,
      ...FLASHCARDS_REFUERZO,
      ...LOCATION_CARDS,
    ];
    return category === 'all' ? all : all.filter((card) => card.category === category);
  }

  // --- Memory ---------------------------------------------------------------

  startMemory(pairs?: MemoryPair[]): void {
    this.clearMemoryTimers();
    const category = this.category();
    const allPairs = [
      ...MEMORY_PAIRS,
      ...MEMORY_MORE,
      ...MEMORY_MORE_2,
      ...MEMORY_REFUERZO,
      ...LOCATION_MEMORY,
    ];
    let pool = pairs?.length
      ? pairs
      : category === 'all'
        ? allPairs
        : allPairs.filter((pair) => pair.category === category);
    // A round needs enough pairs: with a narrow category, use all topics.
    if (pool.length < MEMORY_PAIRS_PER_ROUND) pool = allPairs;
    const chosen = this.shuffle(pool).slice(0, MEMORY_PAIRS_PER_ROUND);
    const cards: MemoryCard[] = [];
    chosen.forEach((pair, index) => {
      cards.push(
        { uid: `p${index}-term`, pairId: pair.id, text: pair.term, category: pair.category },
        {
          uid: `p${index}-definition`,
          pairId: pair.id,
          text: pair.definition,
          category: pair.category,
        },
      );
    });
    this.memoryCards.set(this.shuffle(cards));
    this.memoryOpen.set([]);
    this.memoryMatched.set([]);
    this.memoryMoves.set(0);
    this.memorySeconds.set(0);
    this.memoryLocked.set(false);
    this.memoryFinished.set(false);
  }

  openMemory(index: number): void {
    if (this.memoryLocked() || this.memoryFinished()) return;
    if (this.memoryOpen().includes(index)) return;
    const card = this.memoryCards()[index];
    if (!card || this.memoryMatched().includes(card.pairId)) return;

    if (this.memoryOpen().length === 0) this.startMemoryClock();
    const open = [...this.memoryOpen(), index];
    this.memoryOpen.set(open);
    if (open.length < 2) return;

    this.memoryMoves.update((value) => value + 1);
    const [firstIndex, secondIndex] = open;
    const first = this.memoryCards()[firstIndex];
    const second = this.memoryCards()[secondIndex];
    if (!first || !second) return;

    if (first.pairId === second.pairId) {
      this.memoryMatched.update((list) => [...list, first.pairId]);
      this.memoryOpen.set([]);
      if (this.memoryMatched().length === this.memoryPairCount()) {
        this.stopMemoryClock();
        this.memoryFinished.set(true);
      }
      return;
    }

    this.memoryLocked.set(true);
    this.memoryCloseTimer = window.setTimeout(() => {
      this.memoryOpen.set([]);
      this.memoryLocked.set(false);
      this.memoryCloseTimer = null;
    }, 900);
  }

  isMemoryOpen(index: number): boolean {
    return this.memoryOpen().includes(index);
  }

  isMemoryMatched(card: MemoryCard): boolean {
    return this.memoryMatched().includes(card.pairId);
  }

  restartMemory(): void {
    this.startMemory();
  }

  private startMemoryClock(): void {
    if (this.memoryTimer !== null) return;
    this.memoryTimer = window.setInterval(() => {
      this.memorySeconds.update((value) => value + 1);
    }, 1000);
  }

  private stopMemoryClock(): void {
    if (this.memoryTimer === null) return;
    window.clearInterval(this.memoryTimer);
    this.memoryTimer = null;
  }

  private clearMemoryTimers(): void {
    this.stopMemoryClock();
    if (this.memoryCloseTimer !== null) {
      window.clearTimeout(this.memoryCloseTimer);
      this.memoryCloseTimer = null;
    }
  }

  // --- True or false --------------------------------------------------------

  readonly tfQueue = signal<TrueFalseQuestion[]>([]);
  readonly tfIndex = signal(0);
  readonly tfSelected = signal<boolean | null>(null);
  readonly tfCorrectCount = signal(0);
  readonly tfWrong = signal<TrueFalseQuestion[]>([]);
  readonly tfFinished = signal(false);
  readonly tfStreak = signal(0);
  readonly tfBestStreak = signal(0);

  readonly currentTrueFalse = computed(() => this.tfQueue()[this.tfIndex()] ?? null);
  readonly tfProgress = computed(() =>
    this.tfQueue().length ? ((this.tfIndex() + 1) / this.tfQueue().length) * 100 : 0,
  );
  readonly tfLast = computed(() => this.tfIndex() === this.tfQueue().length - 1);
  readonly tfCorrectNow = computed(() => {
    const question = this.currentTrueFalse();
    const selected = this.tfSelected();
    return question !== null && selected !== null && question.answer === selected;
  });

  startTrueFalse(questions?: TrueFalseQuestion[]): void {
    this.tfQueue.set(this.shuffle(questions?.length ? questions : this.tfPool()));
    this.tfIndex.set(0);
    this.tfSelected.set(null);
    this.tfCorrectCount.set(0);
    this.tfWrong.set([]);
    this.tfFinished.set(false);
    this.tfStreak.set(0);
    this.tfBestStreak.set(0);
  }

  chooseTrueFalse(value: boolean): void {
    if (this.tfSelected() !== null) return;
    const question = this.currentTrueFalse();
    if (question === null) return;
    this.tfSelected.set(value);
    if (question.answer === value) {
      this.tfCorrectCount.update((count) => count + 1);
      this.tfStreak.update((count) => count + 1);
      this.tfBestStreak.set(Math.max(this.tfBestStreak(), this.tfStreak()));
    } else {
      this.tfWrong.update((list) => [...list, question]);
      this.tfStreak.set(0);
    }
  }

  nextTrueFalse(): void {
    if (this.tfSelected() === null) return;
    if (this.tfLast()) {
      this.tfFinished.set(true);
      return;
    }
    this.tfIndex.update((index) => index + 1);
    this.tfSelected.set(null);
  }

  reviewWrongTrueFalse(): void {
    const wrong = [...this.tfWrong()];
    if (wrong.length) this.startTrueFalse(wrong);
  }

  private tfPool(): TrueFalseQuestion[] {
    const category = this.category();
    const all = [...TRUE_FALSE, ...TRUE_FALSE_MORE, ...TRUE_FALSE_REFUERZO, ...LOCATION_TF];
    return category === 'all' ? all : all.filter((question) => question.category === category);
  }

  // --- Fill in the blank ----------------------------------------------------

  readonly fillQueue = signal<FillBlankQuestion[]>([]);
  readonly fillIndex = signal(0);
  readonly fillSelected = signal<number | null>(null);
  readonly fillCorrectCount = signal(0);
  readonly fillWrong = signal<FillBlankQuestion[]>([]);
  readonly fillFinished = signal(false);
  readonly fillStreak = signal(0);
  readonly fillBestStreak = signal(0);

  readonly currentFill = computed(() => this.fillQueue()[this.fillIndex()] ?? null);
  readonly fillProgress = computed(() =>
    this.fillQueue().length ? ((this.fillIndex() + 1) / this.fillQueue().length) * 100 : 0,
  );
  readonly fillLast = computed(() => this.fillIndex() === this.fillQueue().length - 1);
  readonly fillCorrectNow = computed(() => {
    const question = this.currentFill();
    const selected = this.fillSelected();
    return question !== null && selected !== null && question.options[selected] === question.answer;
  });

  startFill(questions?: FillBlankQuestion[]): void {
    const pool = questions?.length ? questions : this.fillPool();
    const prepared = pool.map((question) => ({
      ...question,
      options: this.shuffle(question.options),
    }));
    this.fillQueue.set(this.shuffle(prepared));
    this.fillIndex.set(0);
    this.fillSelected.set(null);
    this.fillCorrectCount.set(0);
    this.fillWrong.set([]);
    this.fillFinished.set(false);
    this.fillStreak.set(0);
    this.fillBestStreak.set(0);
  }

  chooseFill(index: number): void {
    if (this.fillSelected() !== null) return;
    const question = this.currentFill();
    if (question === null) return;
    this.fillSelected.set(index);
    if (question.options[index] === question.answer) {
      this.fillCorrectCount.update((count) => count + 1);
      this.fillStreak.update((count) => count + 1);
      this.fillBestStreak.set(Math.max(this.fillBestStreak(), this.fillStreak()));
    } else {
      this.fillWrong.update((list) => [...list, question]);
      this.fillStreak.set(0);
    }
  }

  nextFill(): void {
    if (this.fillSelected() === null) return;
    if (this.fillLast()) {
      this.fillFinished.set(true);
      return;
    }
    this.fillIndex.update((index) => index + 1);
    this.fillSelected.set(null);
  }

  reviewWrongFill(): void {
    const wrong = [...this.fillWrong()];
    if (wrong.length) this.startFill(wrong);
  }

  private fillPool(): FillBlankQuestion[] {
    const category = this.category();
    const all = [...FILL_BLANKS, ...FILL_MORE, ...FILL_REFUERZO, ...LOCATION_FILL];
    return category === 'all' ? all : all.filter((question) => question.category === category);
  }

  // --- Order the flow -------------------------------------------------------

  readonly orderQueue = signal<OrderSet[]>([]);
  readonly orderIndex = signal(0);
  readonly orderPool = signal<string[]>([]);
  readonly orderPicked = signal<string[]>([]);
  readonly orderChecked = signal(false);
  readonly orderCorrect = signal(false);
  readonly orderScore = signal(0);
  readonly orderWrong = signal<OrderSet[]>([]);
  readonly orderFinished = signal(false);

  readonly currentOrder = computed(() => this.orderQueue()[this.orderIndex()] ?? null);
  readonly orderProgress = computed(() =>
    this.orderQueue().length ? ((this.orderIndex() + 1) / this.orderQueue().length) * 100 : 0,
  );
  readonly orderLast = computed(() => this.orderIndex() === this.orderQueue().length - 1);

  startOrder(sets?: OrderSet[]): void {
    const pool = sets?.length ? sets : this.orderPoolSource();
    const queue = this.shuffle(pool);
    this.orderQueue.set(queue);
    this.orderIndex.set(0);
    this.orderScore.set(0);
    this.orderWrong.set([]);
    this.orderFinished.set(false);
    this.prepareOrder(queue[0]);
  }

  pickOrderStep(step: string): void {
    if (this.orderChecked() || this.orderPicked().includes(step)) return;
    const current = this.currentOrder();
    if (current === null) return;
    const picked = [...this.orderPicked(), step];
    this.orderPicked.set(picked);
    if (picked.length === current.steps.length) this.checkOrder();
  }

  undoOrderStep(): void {
    if (this.orderChecked() || !this.orderPicked().length) return;
    this.orderPicked.update((picked) => picked.slice(0, -1));
  }

  nextOrder(): void {
    if (!this.orderChecked()) return;
    if (this.orderLast()) {
      this.orderFinished.set(true);
      return;
    }
    this.orderIndex.update((index) => index + 1);
    this.prepareOrder(this.currentOrder());
  }

  reviewWrongOrder(): void {
    const wrong = [...this.orderWrong()];
    if (wrong.length) this.startOrder(wrong);
  }

  restartOrder(): void {
    this.startOrder();
  }

  private prepareOrder(set: OrderSet | null | undefined): void {
    if (!set) return;
    this.orderPool.set(this.shuffle(set.steps));
    this.orderPicked.set([]);
    this.orderChecked.set(false);
    this.orderCorrect.set(false);
  }

  private checkOrder(): void {
    const current = this.currentOrder();
    if (current === null) return;
    const correct = this.orderPicked().every((step, index) => current.steps[index] === step);
    this.orderChecked.set(true);
    this.orderCorrect.set(correct);
    if (correct) this.orderScore.update((score) => score + 1);
    else this.orderWrong.update((list) => [...list, current]);
  }

  private orderPoolSource(): OrderSet[] {
    const category = this.category();
    const all = [
      ...ORDER_SETS,
      ...ORDER_MORE,
      ...ORDER_REFUERZO,
      ...ORDER_MORE_3,
      ...LOCATION_ORDER,
    ];
    return category === 'all' ? all : all.filter((set) => set.category === category);
  }

  // --- Hangman ---------------------------------------------------------------

  readonly hangmanAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  readonly hangmanQueue = signal<HangmanWord[]>([]);
  readonly hangmanIndex = signal(0);
  readonly hangmanGuessed = signal<string[]>([]);
  readonly hangmanErrors = signal(0);
  readonly hangmanScore = signal(0);
  readonly hangmanRoundOver = signal(false);
  readonly hangmanWon = signal(false);
  readonly hangmanFinished = signal(false);

  readonly currentHangman = computed(() => this.hangmanQueue()[this.hangmanIndex()] ?? null);
  readonly hangmanProgress = computed(() =>
    this.hangmanQueue().length ? ((this.hangmanIndex() + 1) / this.hangmanQueue().length) * 100 : 0,
  );
  readonly hangmanMasked = computed(() => {
    const word = this.currentHangman();
    if (!word) return '';
    return word.term
      .split('')
      .map((letter) =>
        letter === ' ' ? ' ' : this.hangmanGuessed().includes(letter) ? letter : '_',
      )
      .join(' ');
  });

  startHangman(words?: HangmanWord[]): void {
    const category = this.category();
    const allWords = [...HANGMAN_WORDS, ...HANGMAN_MORE_100];
    let pool = words?.length
      ? words
      : category === 'all'
        ? allWords
        : allWords.filter((word) => word.category === category);
    if (!pool.length) pool = allWords;
    this.hangmanQueue.set(this.shuffle(pool));
    this.hangmanIndex.set(0);
    this.hangmanScore.set(0);
    this.hangmanFinished.set(false);
    this.resetHangmanRound();
  }

  guessHangman(letter: string): void {
    if (this.hangmanRoundOver() || this.hangmanGuessed().includes(letter)) return;
    const word = this.currentHangman();
    if (!word) return;
    this.hangmanGuessed.update((guessed) => [...guessed, letter]);
    if (!word.term.includes(letter)) this.hangmanErrors.update((errors) => errors + 1);
    const complete = word.term
      .split('')
      .every((char) => char === ' ' || this.hangmanGuessed().includes(char));
    if (this.hangmanErrors() >= 6) {
      this.hangmanRoundOver.set(true);
      this.hangmanWon.set(false);
    } else if (complete) {
      this.hangmanRoundOver.set(true);
      this.hangmanWon.set(true);
      this.hangmanScore.update((score) => score + 1);
    }
  }

  nextHangman(): void {
    if (!this.hangmanRoundOver()) return;
    if (this.hangmanIndex() === this.hangmanQueue().length - 1) {
      this.hangmanFinished.set(true);
      return;
    }
    this.hangmanIndex.update((index) => index + 1);
    this.resetHangmanRound();
  }

  restartHangman(): void {
    this.startHangman();
  }

  private resetHangmanRound(): void {
    this.hangmanGuessed.set([]);
    this.hangmanErrors.set(0);
    this.hangmanRoundOver.set(false);
    this.hangmanWon.set(false);
  }

  // --- Classify --------------------------------------------------------------

  readonly classifyQueue = signal<ClassifyItem[]>([]);
  readonly classifyIndex = signal(0);
  readonly classifySelected = signal<DefenseCategory | null>(null);
  readonly classifyCorrectCount = signal(0);
  readonly classifyWrong = signal<ClassifyItem[]>([]);
  readonly classifyFinished = signal(false);
  readonly classifyStreak = signal(0);
  readonly classifyBestStreak = signal(0);

  readonly currentClassify = computed(() => this.classifyQueue()[this.classifyIndex()] ?? null);
  readonly classifyProgress = computed(() =>
    this.classifyQueue().length
      ? ((this.classifyIndex() + 1) / this.classifyQueue().length) * 100
      : 0,
  );
  readonly classifyLast = computed(() => this.classifyIndex() === this.classifyQueue().length - 1);
  readonly classifyCorrectNow = computed(() => {
    const item = this.currentClassify();
    const selected = this.classifySelected();
    return item !== null && selected !== null && item.answer === selected;
  });

  startClassify(items?: ClassifyItem[]): void {
    const category = this.category();
    const allItems = [...CLASSIFY_ITEMS, ...LOCATION_CLASSIFY];
    let pool = items?.length
      ? items
      : category === 'all'
        ? allItems
        : category === 'code'
          ? [...LOCATION_CLASSIFY]
          : allItems.filter((item) => item.answer === category);
    if (!pool.length) pool = allItems;
    this.classifyQueue.set(this.shuffle(pool));
    this.classifyIndex.set(0);
    this.classifySelected.set(null);
    this.classifyCorrectCount.set(0);
    this.classifyWrong.set([]);
    this.classifyFinished.set(false);
    this.classifyStreak.set(0);
    this.classifyBestStreak.set(0);
  }

  chooseClassify(category: DefenseCategory): void {
    if (this.classifySelected() !== null) return;
    const item = this.currentClassify();
    if (!item) return;
    this.classifySelected.set(category);
    if (item.answer === category) {
      this.classifyCorrectCount.update((count) => count + 1);
      this.classifyStreak.update((count) => count + 1);
      this.classifyBestStreak.set(Math.max(this.classifyBestStreak(), this.classifyStreak()));
    } else {
      this.classifyWrong.update((list) => [...list, item]);
      this.classifyStreak.set(0);
    }
  }

  nextClassify(): void {
    if (this.classifySelected() === null) return;
    if (this.classifyLast()) {
      this.classifyFinished.set(true);
      return;
    }
    this.classifyIndex.update((index) => index + 1);
    this.classifySelected.set(null);
  }

  reviewWrongClassify(): void {
    const wrong = [...this.classifyWrong()];
    if (wrong.length) this.startClassify(wrong);
  }

  // --- Match columns ---------------------------------------------------------

  readonly matchPairs = signal<MemoryPair[]>([]);
  readonly matchTerms = signal<string[]>([]);
  readonly matchDefinitions = signal<string[]>([]);
  readonly matchSelectedTerm = signal<string | null>(null);
  readonly matchMatched = signal<string[]>([]);
  readonly matchMistakes = signal(0);
  readonly matchFinished = signal(false);

  startMatch(): void {
    const category = this.category();
    const termSeen = new Set<string>();
    const definitionSeen = new Set<string>();
    const unique = [
      ...MEMORY_PAIRS,
      ...MEMORY_MORE,
      ...MEMORY_MORE_2,
      ...MEMORY_REFUERZO,
      ...LOCATION_MEMORY,
    ].filter((pair) => {
      if (category !== 'all' && pair.category !== category) return false;
      if (termSeen.has(pair.term) || definitionSeen.has(pair.definition)) return false;
      termSeen.add(pair.term);
      definitionSeen.add(pair.definition);
      return true;
    });
    const pool =
      unique.length >= 5
        ? unique
        : [
            ...MEMORY_PAIRS,
            ...MEMORY_MORE,
            ...MEMORY_MORE_2,
            ...MEMORY_REFUERZO,
            ...LOCATION_MEMORY,
          ];
    const chosen = this.shuffle(pool).slice(0, 5);
    this.matchPairs.set(chosen);
    this.matchTerms.set(this.shuffle(chosen.map((pair) => pair.term)));
    this.matchDefinitions.set(this.shuffle(chosen.map((pair) => pair.definition)));
    this.matchSelectedTerm.set(null);
    this.matchMatched.set([]);
    this.matchMistakes.set(0);
    this.matchFinished.set(false);
  }

  chooseMatchTerm(term: string): void {
    if (this.matchFinished()) return;
    const pair = this.matchPairs().find((item) => item.term === term);
    if (!pair || this.matchMatched().includes(pair.id)) return;
    this.matchSelectedTerm.set(term);
  }

  chooseMatchDefinition(definition: string): void {
    const term = this.matchSelectedTerm();
    if (!term || this.matchFinished()) return;
    const termPair = this.matchPairs().find((item) => item.term === term);
    const definitionPair = this.matchPairs().find((item) => item.definition === definition);
    if (!termPair || !definitionPair) return;
    if (termPair.id === definitionPair.id && !this.matchMatched().includes(termPair.id)) {
      this.matchMatched.update((list) => [...list, termPair.id]);
      this.matchSelectedTerm.set(null);
      if (this.matchMatched().length === this.matchPairs().length) this.matchFinished.set(true);
    } else {
      this.matchMistakes.update((mistakes) => mistakes + 1);
      this.matchSelectedTerm.set(null);
    }
  }

  restartMatch(): void {
    this.startMatch();
  }

  isMatchTermDone(term: string): boolean {
    const pair = this.matchPairs().find((item) => item.term === term);
    return pair !== undefined && this.matchMatched().includes(pair.id);
  }

  isMatchDefinitionDone(definition: string): boolean {
    const pair = this.matchPairs().find((item) => item.definition === definition);
    return pair !== undefined && this.matchMatched().includes(pair.id);
  }

  // --- Rush ------------------------------------------------------------------

  readonly rushQueue = signal<QuizQuestion[]>([]);
  readonly rushIndex = signal(0);
  readonly rushScore = signal(0);
  readonly rushSeconds = signal(60);
  readonly rushFinished = signal(false);
  private rushTimer: number | null = null;

  readonly currentRush = computed(() => this.rushQueue()[this.rushIndex()] ?? null);
  readonly rushProgress = computed(() =>
    this.rushQueue().length ? ((this.rushIndex() + 1) / this.rushQueue().length) * 100 : 0,
  );

  startRush(): void {
    this.stopRushClock();
    const pool = this.quizPool();
    this.rushQueue.set(this.shuffle(pool).slice(0, 30));
    this.rushIndex.set(0);
    this.rushScore.set(0);
    this.rushSeconds.set(60);
    this.rushFinished.set(false);
    this.rushTimer = window.setInterval(() => {
      const next = this.rushSeconds() - 1;
      this.rushSeconds.set(next);
      if (next <= 0) this.finishRush();
    }, 1000);
  }

  chooseRush(index: number): void {
    if (this.rushFinished()) return;
    const question = this.currentRush();
    if (!question) return;
    if (question.options[index] === question.answer) this.rushScore.update((score) => score + 1);
    if (this.rushIndex() === this.rushQueue().length - 1) {
      this.finishRush();
      return;
    }
    this.rushIndex.update((value) => value + 1);
  }

  restartRush(): void {
    this.startRush();
  }

  stopRushClock(): void {
    if (this.rushTimer === null) return;
    window.clearInterval(this.rushTimer);
    this.rushTimer = null;
  }

  private finishRush(): void {
    this.stopRushClock();
    this.rushFinished.set(true);
  }

  // --- Guess the concept -----------------------------------------------------

  readonly guessQueue = signal<GuessQuestion[]>([]);
  readonly guessIndex = signal(0);
  readonly guessSelected = signal<number | null>(null);
  readonly guessCorrectCount = signal(0);
  readonly guessWrong = signal<GuessQuestion[]>([]);
  readonly guessFinished = signal(false);
  readonly guessStreak = signal(0);
  readonly guessBestStreak = signal(0);

  readonly currentGuess = computed(() => this.guessQueue()[this.guessIndex()] ?? null);
  readonly guessProgress = computed(() =>
    this.guessQueue().length ? ((this.guessIndex() + 1) / this.guessQueue().length) * 100 : 0,
  );
  readonly guessLast = computed(() => this.guessIndex() === this.guessQueue().length - 1);
  readonly guessCorrectNow = computed(() => {
    const question = this.currentGuess();
    const selected = this.guessSelected();
    return (
      question !== null && selected !== null && question.options[selected] === question.pair.term
    );
  });

  startGuess(questions?: GuessQuestion[]): void {
    if (questions?.length) {
      this.guessQueue.set(this.shuffle(questions));
    } else {
      const pairs = this.guessPairPool();
      const queue = pairs.map((pair) => {
        const others = this.shuffle(
          pairs.filter((item) => item.id !== pair.id).map((item) => item.term),
        ).slice(0, 3);
        return { pair, options: this.shuffle([pair.term, ...others]) };
      });
      this.guessQueue.set(this.shuffle(queue));
    }
    this.guessIndex.set(0);
    this.guessSelected.set(null);
    this.guessCorrectCount.set(0);
    this.guessWrong.set([]);
    this.guessFinished.set(false);
    this.guessStreak.set(0);
    this.guessBestStreak.set(0);
  }

  chooseGuess(index: number): void {
    if (this.guessSelected() !== null) return;
    const question = this.currentGuess();
    if (!question) return;
    this.guessSelected.set(index);
    if (question.options[index] === question.pair.term) {
      this.guessCorrectCount.update((count) => count + 1);
      this.guessStreak.update((count) => count + 1);
      this.guessBestStreak.set(Math.max(this.guessBestStreak(), this.guessStreak()));
    } else {
      this.guessWrong.update((list) => [...list, question]);
      this.guessStreak.set(0);
    }
  }

  nextGuess(): void {
    if (this.guessSelected() === null) return;
    if (this.guessLast()) {
      this.guessFinished.set(true);
      return;
    }
    this.guessIndex.update((index) => index + 1);
    this.guessSelected.set(null);
  }

  reviewWrongGuess(): void {
    const wrong = [...this.guessWrong()];
    if (wrong.length) this.startGuess(wrong);
  }

  private guessPairPool(): MemoryPair[] {
    const category = this.category();
    const seen = new Set<string>();
    return [
      ...MEMORY_PAIRS,
      ...MEMORY_MORE,
      ...MEMORY_MORE_2,
      ...MEMORY_REFUERZO,
      ...LOCATION_MEMORY,
    ].filter((pair) => {
      if (category !== 'all' && pair.category !== category) return false;
      if (seen.has(pair.term)) return false;
      seen.add(pair.term);
      return true;
    });
  }

  // --- Read and answer -------------------------------------------------------

  readonly readingQueue = signal<Reading[]>([]);
  readonly readingIndex = signal(0);
  readonly readingPhase = signal<'read' | 'quiz'>('read');
  readonly readingQuestionIndex = signal(0);
  readonly readingSelected = signal<number | null>(null);
  readonly readingCorrect = signal(0);
  readonly readingWrong = signal<ReadingQuestion[]>([]);
  readonly readingFinished = signal(false);

  readonly currentReading = computed(() => this.readingQueue()[this.readingIndex()] ?? null);
  readonly currentReadingQuestion = computed(() => {
    const reading = this.currentReading();
    return reading?.questions[this.readingQuestionIndex()] ?? null;
  });
  readonly readingProgress = computed(() =>
    this.readingQueue().length ? ((this.readingIndex() + 1) / this.readingQueue().length) * 100 : 0,
  );
  readonly readingQuestionTotal = computed(() =>
    this.readingQueue().reduce((total, reading) => total + reading.questions.length, 0),
  );
  readonly readingQuestionsCount = computed(() => this.currentReading()?.questions.length ?? 0);
  readonly readingQuestionProgress = computed(() =>
    this.readingQuestionsCount()
      ? ((this.readingQuestionIndex() + 1) / this.readingQuestionsCount()) * 100
      : 0,
  );
  readonly readingLastQuestion = computed(
    () => this.readingQuestionIndex() === this.readingQuestionsCount() - 1,
  );
  readonly readingLast = computed(() => this.readingIndex() === this.readingQueue().length - 1);
  readonly readingCorrectNow = computed(() => {
    const question = this.currentReadingQuestion();
    const selected = this.readingSelected();
    return question !== null && selected !== null && question.options[selected] === question.answer;
  });

  startReadings(readings?: Reading[]): void {
    const category = this.category();
    const allReadings = [...READINGS, ...LOCATION_READINGS, ...READINGS_MORE];
    let pool = readings?.length
      ? readings
      : category === 'all'
        ? allReadings
        : allReadings.filter((reading) => reading.category === category);
    if (!pool.length) pool = allReadings;
    this.readingQueue.set(this.shuffle(pool));
    this.readingIndex.set(0);
    this.readingPhase.set('read');
    this.readingQuestionIndex.set(0);
    this.readingSelected.set(null);
    this.readingCorrect.set(0);
    this.readingWrong.set([]);
    this.readingFinished.set(false);
  }

  beginReadingQuestions(): void {
    this.readingPhase.set('quiz');
    this.readingQuestionIndex.set(0);
    this.readingSelected.set(null);
  }

  chooseReading(index: number): void {
    if (this.readingSelected() !== null) return;
    const question = this.currentReadingQuestion();
    if (!question) return;
    this.readingSelected.set(index);
    if (question.options[index] === question.answer) {
      this.readingCorrect.update((count) => count + 1);
    } else {
      this.readingWrong.update((list) => [...list, question]);
    }
  }

  nextReadingQuestion(): void {
    if (this.readingSelected() === null) return;
    if (this.readingLastQuestion()) {
      this.nextReading();
      return;
    }
    this.readingQuestionIndex.update((index) => index + 1);
    this.readingSelected.set(null);
  }

  nextReading(): void {
    if (this.readingLast()) {
      this.readingFinished.set(true);
      return;
    }
    this.readingIndex.update((index) => index + 1);
    this.readingPhase.set('read');
    this.readingQuestionIndex.set(0);
    this.readingSelected.set(null);
  }

  restartReadings(): void {
    this.startReadings();
  }

  // --- Technology stack -----------------------------------------------------

  readonly techFlow = TECH_FLOW;
  readonly techQueue = signal<TechQuestion[]>([]);
  readonly techIndex = signal(0);
  readonly techSelected = signal<number | null>(null);
  readonly techCorrect = signal(0);
  readonly techWrong = signal<TechQuestion[]>([]);
  readonly techFinished = signal(false);

  readonly currentTechQuestion = computed(() => this.techQueue()[this.techIndex()] ?? null);
  readonly techProgress = computed(() =>
    this.techQueue().length ? ((this.techIndex() + 1) / this.techQueue().length) * 100 : 0,
  );
  readonly techLast = computed(() => this.techIndex() === this.techQueue().length - 1);
  readonly techCorrectNow = computed(() => {
    const question = this.currentTechQuestion();
    const selected = this.techSelected();
    return question !== null && selected !== null && question.options[selected] === question.answer;
  });

  startTech(items?: TechItem[]): void {
    const all = [...TECH_ITEMS];
    const pool = items?.length ? items : all;
    const dimensions: TechDimension[] = ['purpose', 'now', 'host'];
    const questions = this.shuffle(pool).map((item, index) =>
      this.buildTechQuestion(item, dimensions[index % dimensions.length], all),
    );
    this.techQueue.set(questions);
    this.techIndex.set(0);
    this.techSelected.set(null);
    this.techCorrect.set(0);
    this.techWrong.set([]);
    this.techFinished.set(false);
  }

  chooseTech(index: number): void {
    if (this.techSelected() !== null) return;
    const question = this.currentTechQuestion();
    if (question === null) return;
    this.techSelected.set(index);
    if (question.options[index] === question.answer) {
      this.techCorrect.update((value) => value + 1);
    } else {
      this.techWrong.update((list) => [...list, question]);
    }
  }

  nextTech(): void {
    if (this.techSelected() === null) return;
    if (this.techLast()) {
      this.techFinished.set(true);
      return;
    }
    this.techIndex.update((index) => index + 1);
    this.techSelected.set(null);
  }

  reviewWrongTech(): void {
    const items = [
      ...new Map(this.techWrong().map((question) => [question.item.id, question.item])).values(),
    ];
    if (items.length) this.startTech(items);
  }

  techDimensionLabel(dimension: TechDimension): string {
    if (dimension === 'purpose') return 'Propósito';
    if (dimension === 'now') return 'Qué hace ahora';
    return 'Dónde está alojado';
  }

  private buildTechQuestion(
    item: TechItem,
    dimension: TechDimension,
    all: readonly TechItem[],
  ): TechQuestion {
    const answer = item[dimension];
    const candidates = [
      ...new Set(
        all
          .filter((other) => other.id !== item.id)
          .map((other) => other[dimension])
          .filter((value) => value !== answer),
      ),
    ];
    const options = this.shuffle([answer, ...this.shuffle(candidates).slice(0, 3)]);
    while (options.length < 4) options.push('Ninguna de las anteriores');
    return {
      item,
      dimension,
      prompt: this.techPrompt(item, dimension),
      options,
      answer,
    };
  }

  private techPrompt(item: TechItem, dimension: TechDimension): string {
    if (dimension === 'purpose') return `¿Para qué sirve ${item.name}?`;
    if (dimension === 'now') return `¿Qué está haciendo ${item.name} en este proyecto ahora?`;
    return `¿Dónde está alojado ${item.name}?`;
  }

  // --- Utilities ------------------------------------------------------------

  private shuffle<T>(items: readonly T[]): T[] {
    const copy = [...items];
    for (let index = copy.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      [copy[index], copy[swap]] = [copy[swap], copy[index]];
    }
    return copy;
  }
}
