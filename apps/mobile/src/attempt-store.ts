import type { ProgressStorage } from './progress-store';
export type AttemptRecord={id:string;userId:string;seed:string;parameters:unknown;exerciseIndex:number;revision:number;elapsedMs:number;startedAt:string;status:'in-progress'|'completed'};
export type AttemptSnapshot<T>={attempts:Record<string,T>;deleting?:boolean};
const locks=new Map<string,Promise<unknown>>();
export class AttemptStore<T extends AttemptRecord> {
  private validator:(a:T,userId:string)=>void;
  private allowBacktracking:boolean;
  private key:string;
  private userId:string;
  private storage:ProgressStorage;
  constructor(userId:string,storage:ProgressStorage,privateValidator:(a:T,userId:string)=>void,namespace:string,privateBacktracking=false){this.validator=privateValidator;this.allowBacktracking=privateBacktracking;this.userId=userId;this.storage=storage;this.key=`${namespace}.${userId}`;}
  private serial<T>(action:()=>Promise<T>){const prior=locks.get(this.key)??Promise.resolve();const task=prior.catch(()=>undefined).then(action);locks.set(this.key,task);void task.finally(()=>{if(locks.get(this.key)===task)locks.delete(this.key);}).catch(()=>undefined);return task;}
  private async read():Promise<AttemptSnapshot<T>>{const raw=await this.storage.getItem(this.key);if(!raw)return {attempts:{}};const value=JSON.parse(raw);if(!value || !value.attempts || typeof value.attempts!=='object' || Array.isArray(value.attempts) || (value.deleting!==undefined && typeof value.deleting!=='boolean'))throw new Error('Invalid saved practice. Data has been kept.');for(const [id,a] of Object.entries(value.attempts)){this.validator(a as T,this.userId);if((a as T).id!==id)throw new Error('Invalid attempt key');}return value;}
  load(){return this.serial(()=>this.read());}
  save(a:T){return this.serial(async()=>{
    this.validator(a,this.userId);const snapshot=await this.read();if(snapshot.deleting)throw new Error('Account deletion pending');
    const previous=snapshot.attempts[a.id];
    if(previous){
      if(previous.status==='completed'){if(JSON.stringify(a)!==JSON.stringify(previous))throw new Error('Completed practice is immutable');return snapshot;}
      if(a.revision<=previous.revision || a.startedAt!==previous.startedAt || a.seed!==previous.seed || JSON.stringify(a.parameters)!==JSON.stringify(previous.parameters) || a.elapsedMs<previous.elapsedMs || (!this.allowBacktracking && a.exerciseIndex<previous.exerciseIndex) || a.exerciseIndex>previous.exerciseIndex+1)throw new Error('Stale or conflicting practice save');
    }else if(a.revision!==0 || a.exerciseIndex!==0 || a.status!=='in-progress')throw new Error('Start a new attempt first');
    snapshot.attempts[a.id]=a;await this.storage.setItem(this.key,JSON.stringify(snapshot));return snapshot;
  });}
  eraseForDeletion(){return this.serial(async()=>{const snapshot:AttemptSnapshot<T>={attempts:{},deleting:true};await this.storage.setItem(this.key,JSON.stringify(snapshot));return snapshot;});}
}
