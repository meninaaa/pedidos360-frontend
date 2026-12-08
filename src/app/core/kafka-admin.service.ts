import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface CreateKafkaTopicRequest {
  name: string;
  partitions: number;
  replicationFactor: number;
  retentionMs: number;
}

@Injectable({
  providedIn: 'root'
})
export class KafkaAdminService {
  private http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/kafka-admin`;

  getTopics(): Observable<any[]> {
    return this.http.get<any[]>(`${this.baseUrl}/topics`);
  }

  getTopicDetail(name: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/topics/${encodeURIComponent(name)}`);
  }

  createTopic(payload: CreateKafkaTopicRequest): Observable<any> {
    return this.http.post<any>(`${this.baseUrl}/topics`, payload);
  }

  /**
   * Actualiza la configuración de un tópico. Recibe claves de Kafka ('retention.ms', 'cleanup.policy', ...)
   * y las traduce al DTO que espera ms-kafka_admin (PUT /topics/{name}).
   */
  updateTopicConfig(name: string, configs: Record<string, string>): Observable<any> {
    const body: Record<string, any> = {};
    if (configs['retention.ms'] !== undefined) body['retentionMs'] = Number(configs['retention.ms']);
    if (configs['retention.bytes'] !== undefined) body['retentionBytes'] = Number(configs['retention.bytes']);
    if (configs['cleanup.policy'] !== undefined) body['cleanupPolicy'] = configs['cleanup.policy'];
    if (configs['min.insync.replicas'] !== undefined) body['minInsyncReplicas'] = Number(configs['min.insync.replicas']);
    if (configs['partitions'] !== undefined) body['newPartitionCount'] = Number(configs['partitions']);
    return this.http.put<any>(`${this.baseUrl}/topics/${encodeURIComponent(name)}`, body);
  }

  deleteTopic(name: string): Observable<any> {
    return this.http.delete<any>(`${this.baseUrl}/topics/${encodeURIComponent(name)}`);
  }

  getConsumerGroups(): Observable<string[]> {
    return this.http.get<string[]>(`${this.baseUrl}/consumer-groups`);
  }

  getConsumerGroupDetail(groupId: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/consumer-groups/${encodeURIComponent(groupId)}`);
  }
}
