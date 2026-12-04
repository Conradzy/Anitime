import { OAuth2Client, type TokenPayload } from 'google-auth-library';
import jwt from 'jsonwebtoken';

// OAuth client IDs are public identifiers, not secrets. Override for another deployment.
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '863914614207-87f713kjfet5353gar6o8q3irsi4r0qp.apps.googleusercontent.com';
const client = new OAuth2Client(GOOGLE_CLIENT_ID);

export function googleIdentity(payload: TokenPayload | undefined, nonce: string) {
  if (!payload || (payload as TokenPayload & { nonce?: string }).nonce !== nonce) {
    throw new Error('Invalid Google identity or sign-in challenge.');
  }
  return identityFromPayload(payload);
}

function identityFromPayload(payload: TokenPayload | undefined) {
  if (!payload?.sub || !payload.email || payload.email_verified !== true) throw new Error('Invalid Google identity.');
  return {
    sub: payload.sub,
    email: payload.email.trim().toLowerCase(),
    name: (payload.name || '').trim().slice(0, 120),
    authoritativeEmail: payload.email.toLowerCase().endsWith('@gmail.com') || Boolean(payload.hd),
  };
}

export async function verifyGoogleCredential(credential: string, nonce: string) {
  if (credential.startsWith('oauth:')) {
    const payload = jwt.verify(credential.slice(6), process.env.JWT_SECRET!, {
      algorithms: ['HS256'], audience: 'anitime-google-continuation', issuer: 'anitime',
    });
    if (typeof payload === 'string' || payload.nonce !== nonce || !payload.identity) throw new Error('Invalid continuation.');
    return payload.identity as ReturnType<typeof identityFromPayload>;
  }
  const ticket = await client.verifyIdToken({ idToken: credential, audience: GOOGLE_CLIENT_ID });
  return googleIdentity(ticket.getPayload(), nonce);
}

export async function exchangeGoogleCode(code: string, origin: string) {
  if (!process.env.GOOGLE_CLIENT_SECRET) throw new Error('Google OAuth is not configured.');
  const oauth = new OAuth2Client(GOOGLE_CLIENT_ID, process.env.GOOGLE_CLIENT_SECRET, origin);
  const { tokens } = await oauth.getToken(code);
  if (!tokens.id_token) throw new Error('Missing Google identity token.');
  const ticket = await client.verifyIdToken({ idToken: tokens.id_token, audience: GOOGLE_CLIENT_ID });
  return identityFromPayload(ticket.getPayload());
}

export function googleContinuation(identity: ReturnType<typeof identityFromPayload>, nonce: string) {
  return 'oauth:' + jwt.sign({ identity, nonce }, process.env.JWT_SECRET!, {
    algorithm: 'HS256', expiresIn: 300, audience: 'anitime-google-continuation', issuer: 'anitime',
  });
}
