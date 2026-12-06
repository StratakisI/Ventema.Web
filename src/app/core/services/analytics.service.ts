import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  FieldSettlementReportDto,
  MultiSeasonTrendsDto,
  SeasonAnalyticsDashboardDto
} from '../models/analytics.models';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/analytics`;

  getSeasonAnalytics(seasonId: string, familyDailyWage: number): Observable<SeasonAnalyticsDashboardDto> {
    const params = new HttpParams().set('familyDailyWage', familyDailyWage);
    return this.http.get<SeasonAnalyticsDashboardDto>(`${this.baseUrl}/seasons/${seasonId}`, { params });
  }

  getTrends(fieldId?: string): Observable<MultiSeasonTrendsDto> {
    let params = new HttpParams();
    if (fieldId) params = params.set('fieldId', fieldId);
    return this.http.get<MultiSeasonTrendsDto>(`${this.baseUrl}/trends`, { params });
  }

  getSettlement(seasonId: string, fieldId: string): Observable<FieldSettlementReportDto> {
    return this.http.get<FieldSettlementReportDto>(
      `${this.baseUrl}/seasons/${seasonId}/fields/${fieldId}/settlement`
    );
  }
}
