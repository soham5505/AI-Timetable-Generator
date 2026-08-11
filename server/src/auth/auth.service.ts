import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { LoginInput, RegisterInput } from "./auth.types";


import prisma from "../lib/prisma";

export class AuthService {
  async register(data: RegisterInput) {
    if (!data.name?.trim() || !data.email?.trim() || !data.password || data.password.length < 8) {
      throw new Error("Name, a valid email, and a password of at least 8 characters are required");
    }

    if (!/^\S+@\S+\.\S+$/.test(data.email)) {
      throw new Error("A valid email address is required");
    }

    const userCount = await prisma.user.count();
    if (userCount > 0) {
      throw new Error("Public registration is disabled after initial administrator setup");
    }

    const existingUser = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    if (existingUser) {
      throw new Error("Email already exists");
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: hashedPassword,
      },
    });

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
  }

  async login(data: LoginInput) {
    if (!process.env.JWT_SECRET) {
      throw new Error("Server authentication is not configured");
    }
    const user = await prisma.user.findUnique({
      where: {
        email: data.email,
      },
    });

    if (!user) {
      throw new Error("Invalid email or password");
    }

    const isPasswordValid = await bcrypt.compare(
      data.password,
      user.password
    );

    if (!isPasswordValid) {
      throw new Error("Invalid email or password");
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET as string,
      // JWT_EXPIRES_IN is "7d" etc. — valid StringValue at runtime;
      // cast to any avoids TS2769 caused by jwt v9 narrowing expiresIn to StringValue
      { expiresIn: (process.env.JWT_EXPIRES_IN ?? "7d") as any }
    );

    return {
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}
