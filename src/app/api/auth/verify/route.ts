import { accountCall, verifyBody } from '@/lib/auth/account';

export const POST = (request: Request) => accountCall(request, 'confirm-email', verifyBody);
