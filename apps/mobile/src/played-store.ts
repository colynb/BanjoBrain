import { AttemptStore,type AttemptSnapshot } from './attempt-store.ts';
import {validateAttempt,type WorkoutAttempt} from './played-workout.ts';
import type {ProgressStorage} from './progress-store';
export type PlayedSnapshot=AttemptSnapshot<WorkoutAttempt>;
export class PlayedStore extends AttemptStore<WorkoutAttempt>{
  constructor(userId:string,storage:ProgressStorage){super(userId,storage,validateAttempt,'banjobrain.played.v1');}
}
