import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, BehaviorSubject } from 'rxjs';

export interface User {
  id: number;
  displayName: string;
  role: 'user' | 'admin';
}

export interface AuthResponse {
  token: string;
  user: User;
}

/** Baza e API-s: e njëjta origjinë (nginx proksoj /api te backend-i); fallback në localhost:3000 gjatë zhvillimit. */
const _host = window.location.hostname;
export const API_BASE = (_host === 'localhost' || _host === '127.0.0.1')
  ? 'http://localhost:3000/api'
  : '/api';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = `${API_BASE}/auth`;
  private currentUser = new BehaviorSubject<User | null>(this.loadUser());

  user$ = this.currentUser.asObservable();

  constructor(private http: HttpClient) {}

  get isLoggedIn(): boolean {
    return !!localStorage.getItem('token');
  }

  get isAdmin(): boolean {
    return this.currentUser.value?.role === 'admin';
  }

  register(email: string, password: string, displayName: string): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/register`, { email, password, displayName });
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, { email, password }).pipe(
      tap((res) => {
        localStorage.setItem('token', res.token);
        localStorage.setItem('user', JSON.stringify(res.user));
        this.currentUser.next(res.user);
      })
    );
  }

  logout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.currentUser.next(null);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  private loadUser(): User | null {
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}