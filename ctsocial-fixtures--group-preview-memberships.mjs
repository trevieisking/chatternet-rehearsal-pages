import views from './ctsocial-fixtures--shared-community.mjs';

// Fictional memberships match the fixture generator in tests/shared-community.test.mjs.
// The visible group list remains authoritative; these labels never grant access.
const game='55555555-5555-4555-8555-555555555555';
const night='44444444-4444-4444-8444-444444444444';
const memberships={owner:[game,night],member:[night],pending:[],blocked:[],signedOut:[]};
export function sampleMemberships(viewer){
  return Object.hasOwn(views,viewer)?new Set(memberships[viewer]):new Set();
}
