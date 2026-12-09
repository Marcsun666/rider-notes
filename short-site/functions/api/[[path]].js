// The short address serves the same game build. API requests share the original
// Worker's model secret, response validation and single classroom quota.
export function onRequest({request,env}) {
  return env.GAME.fetch(request);
}
