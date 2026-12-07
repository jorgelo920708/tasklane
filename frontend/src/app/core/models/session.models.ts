export interface Account {
  id: string;
  name: string;
  email: string;
}

export interface AuthenticationResponse {
  account: Account;
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}
