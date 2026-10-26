import { actions, authenticatedUser } from '../_shared/runtime.ts';
import { deletionHandler } from '../_shared/delete-handler.ts';
Deno.serve(deletionHandler(authenticatedUser, actions));
