export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface JwtPayload {
  id: number;
  email: string;
  role: "ADMIN" | "VIEWER";
}
