export interface DeletionActions {
  enqueue(userId: string): Promise<void>;
  purgeProgress(userId: string): Promise<void>;
  deleteIdentity(userId: string): Promise<void>;
  finish(userId: string): Promise<void>;
}
// Durable request and upload block must precede any destructive operation.
// Every operation is idempotent; a worker can resume after any failed step.
export async function deleteAccount(userId: string, actions: DeletionActions) {
  if (!/^user_[A-Za-z0-9]+$/.test(userId)) throw new Error('Invalid account');
  await actions.enqueue(userId);
  await actions.purgeProgress(userId);
  await actions.deleteIdentity(userId);
  await actions.purgeProgress(userId);
  await actions.finish(userId);
}
