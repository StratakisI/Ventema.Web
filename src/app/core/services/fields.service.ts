import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AddStakeholderRequest,
  FieldDetailDto,
  FieldStakeholderDto,
  FieldSummaryDto,
  FieldWeatherForecastDto,
  UpsertFieldPayload
} from '../models/field.models';

@Injectable({ providedIn: 'root' })
export class FieldsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/fields`;

  getMyFields(): Observable<FieldSummaryDto[]> {
    return this.http.get<FieldSummaryDto[]>(this.baseUrl);
  }

  getById(id: string): Observable<FieldDetailDto> {
    return this.http.get<FieldDetailDto>(`${this.baseUrl}/${id}`);
  }

  create(payload: UpsertFieldPayload): Observable<FieldDetailDto> {
    return this.http.post<FieldDetailDto>(this.baseUrl, payload);
  }

  update(id: string, payload: UpsertFieldPayload): Observable<FieldDetailDto> {
    return this.http.put<FieldDetailDto>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  getWeather(id: string): Observable<FieldWeatherForecastDto> {
    return this.http.get<FieldWeatherForecastDto>(`${this.baseUrl}/${id}/weather`);
  }

  addStakeholder(fieldId: string, request: AddStakeholderRequest): Observable<FieldStakeholderDto> {
    return this.http.post<FieldStakeholderDto>(`${this.baseUrl}/${fieldId}/stakeholders`, request);
  }

  removeStakeholder(fieldId: string, stakeholderId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${fieldId}/stakeholders/${stakeholderId}`);
  }

  acceptInvitation(token: string): Observable<FieldDetailDto> {
    return this.http.post<FieldDetailDto>(`${this.baseUrl}/invitations/${encodeURIComponent(token)}/accept`, {});
  }
}
