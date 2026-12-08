import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface CreateQueueRequest {
  name: string;
  durable?: boolean;
  deadLetterExchange?: string;
  deadLetterRoutingKey?: string;
  messageTtlMs?: number;
}

export interface CreateExchangeRequest {
  name: string;
  type: 'direct' | 'topic' | 'fanout';
  durable?: boolean;
}

export interface BindingRequest {
  exchange: string;
  queue: string;
  routingKey: string;
}

/** Cliente del administrador de RabbitMQ (a través del BFF: /api/bff/rabbit-admin/**, solo rol Admin). */
@Injectable({
  providedIn: 'root'
})
export class RabbitAdminService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/rabbit-admin`;

  getQueues(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/queues`);
  }

  createQueue(payload: CreateQueueRequest): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/queues`, payload);
  }

  deleteQueue(name: string): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}/queues/${encodeURIComponent(name)}`);
  }

  getExchanges(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/exchanges`);
  }

  createExchange(payload: CreateExchangeRequest): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/exchanges`, payload);
  }

  deleteExchange(name: string): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}/exchanges/${encodeURIComponent(name)}`);
  }

  getBindings(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/bindings`);
  }

  createBinding(payload: BindingRequest): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/bindings`, payload);
  }

  deleteBinding(payload: BindingRequest): Observable<any> {
    const params = new HttpParams()
      .set('exchange', payload.exchange)
      .set('queue', payload.queue)
      .set('routingKey', payload.routingKey ?? '');
    return this.http.delete<any>(`${this.baseUrl}/bindings`, { params });
  }
}
