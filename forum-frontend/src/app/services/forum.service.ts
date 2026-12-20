import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE } from './auth.service';

export interface Category {
  id: number;
  slug: string;
  name_sq: string;
  description: string | null;
  topic_count: string;
}

export interface Topic {
  id: number;
  title: string;
  body: string;
  isPinned: boolean;
  isLocked: boolean;
  createdAt: string;
  updatedAt: string;
  authorName: string;
  categorySlug: string;
  categoryName: string;
  replyCount: number;
  voteCount: number;
}

export interface Reply {
  id: number;
  body: string;
  createdAt: string;
  authorId: number;
  authorName: string;
}

export interface TopicDetail extends Topic {
  authorId: number;
  replies: Reply[];
}

export interface AdminUser {
  id: number;
  displayName: string;
  isActive: boolean;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface CategoryRequest {
  id: number;
  slug: string;
  nameSq: string;
  description: string | null;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt: string | null;
  requestedBy: string;
  reviewedByName: string | null;
}

@Injectable({ providedIn: 'root' })
export class ForumService {
  private readonly apiUrl = `${API_BASE}/forum`;
  private readonly authUrl = `${API_BASE}/auth`;

  constructor(private http: HttpClient) {}

  getCategories(): Observable<{ categories: Category[] }> {
    return this.http.get<{ categories: Category[] }>(`${this.apiUrl}/categories`);
  }

  getTopics(category?: string | null): Observable<{ topics: Topic[] }> {
    const params = category ? `?category=${encodeURIComponent(category)}` : '';
    return this.http.get<{ topics: Topic[] }>(`${this.apiUrl}/topics${params}`);
  }

  getTopic(id: number): Observable<{ topic: TopicDetail }> {
    return this.http.get<{ topic: TopicDetail }>(`${this.apiUrl}/topics/${id}`);
  }

  createTopic(category: string, title: string, body: string): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/topics`, { category, title, body });
  }

  createReply(topicId: number, body: string): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/topics/${topicId}/replies`, { body });
  }

  voteTopic(topicId: number): Observable<{ voted: boolean }> {
    return this.http.post<{ voted: boolean }>(`${this.apiUrl}/topics/${topicId}/vote`, {});
  }

  setTopicFlags(topicId: number, flags: { isPinned?: boolean; isLocked?: boolean }): Observable<unknown> {
    return this.http.patch(`${this.apiUrl}/topics/${topicId}/flags`, flags);
  }

  deleteTopic(topicId: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/topics/${topicId}`);
  }

  // Admin: përdoruesit
  getUsers(): Observable<{ users: AdminUser[] }> {
    return this.http.get<{ users: AdminUser[] }>(`${this.authUrl}/users`);
  }

  setUserStatus(userId: number, isActive: boolean): Observable<unknown> {
    return this.http.patch(`${this.authUrl}/users/${userId}/status`, { isActive });
  }

  setUserRole(userId: number, role: 'user' | 'admin'): Observable<unknown> {
    return this.http.patch(`${this.authUrl}/users/${userId}/role`, { role });
  }

  // Kërkesa për kategori të reja
  requestCategory(nameSq: string, description?: string): Observable<unknown> {
    return this.http.post(`${this.apiUrl}/category-requests`, { nameSq, description });
  }

  getCategoryRequests(status?: string): Observable<{ requests: CategoryRequest[] }> {
    const params = status ? `?status=${encodeURIComponent(status)}` : '';
    return this.http.get<{ requests: CategoryRequest[] }>(`${this.apiUrl}/category-requests${params}`);
  }

  reviewCategoryRequest(requestId: number, approve: boolean): Observable<unknown> {
    return this.http.patch(`${this.apiUrl}/category-requests/${requestId}`, { approve });
  }

  // Admin: menaxhimi i kategorive
  updateCategory(categoryId: number, data: { nameSq?: string; description?: string }): Observable<unknown> {
    return this.http.patch(`${this.apiUrl}/categories/${categoryId}`, data);
  }

  deleteCategory(categoryId: number): Observable<unknown> {
    return this.http.delete(`${this.apiUrl}/categories/${categoryId}`);
  }
}