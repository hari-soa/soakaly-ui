export interface Me {
  id: string;
  username: string;
  profileName: string;
  avatarUrl: string | null;
  firstName: string;
  lastName: string;
  birthDate: string | null;
  createdAt: string;
}

export interface AuthenticatedSession {
  status: 'authenticated';
  token: string;
  user: Me;
}

export interface RegistrationRequired {
  status: 'registration_required';
  registrationToken: string;
  prefill: { firstName: string; lastName: string };
}

export type AuthResult = AuthenticatedSession | RegistrationRequired;

export interface RegisterInput {
  registrationToken: string;
  username: string;
  profileName?: string;
  firstName: string;
  lastName: string;
  birthDate?: string | null;
}

export interface PersonName {
  firstName?: string;
  lastName?: string;
}
