/**
 * E053: revisions in words (documents/director.md, Translation step 3). A small fixed vocabulary turned into changes of a director plan's
 * fields; the plan is then compiled and checked again as any plan is. Pure: no DOM, no files. Words in a person's language are mapped to
 * these by whoever asks (a language model comes last, director.md).
 *
 * - `lower`, `higher`: the camera's height. A travel: its clearance and its places' heights (or shares), times 3/4 or 4/3. A beat with
 *   its own `framing.height_m`, or an orbit or crane without a beat before it to continue: that height. Else (the height comes from the
 *   fill and the pitch): the pitch 5 degrees flatter (lower) or steeper (higher), the same fill.
 * - `slower`, `faster`: `timing.pace` times 3/4 or 4/3.
 * - `closer`, `farther`: `framing.fill` times 1.3 or 1/1.3.
 * - `other-side`: `framing.from`, the opposite bearing.
 *
 * A beat that continues the one before it on the same subject takes its camera from there: height (without its own), side and, without
 * a fill of its own, distance are changed where that run of beats starts.
 */
import { type BeatReport, type DirectorPlan } from "./director-plan.js";
export declare const REVISION_WORDS: readonly ["lower", "higher", "slower", "faster", "closer", "farther", "other-side"];
export type RevisionWord = (typeof REVISION_WORDS)[number];
/** One request: a word for a beat (1 is the first) or for every beat it applies to. */
export interface Revision {
    beat: number | "all";
    word: RevisionWord;
}
export interface Change {
    beat: number;
    field: string;
    from: unknown;
    to: unknown;
}
export interface RevisionResult {
    plan: DirectorPlan;
    changes: Change[];
    refused: string[];
}
/** "3 lower; all slower" -> revisions. */
export declare function parseRevisions(text: string): Revision[];
/** `reports`: the compiled plan's (a word is relative to what the camera does now). */
export declare function revisePlan(plan: DirectorPlan, revisions: readonly Revision[], reports: readonly BeatReport[]): RevisionResult;
