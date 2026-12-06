import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  FieldCareLogDto,
  FieldPlanStatus,
  HarvestLogDto,
  HarvestSeasonDto,
  MillBatchDto,
  OilDistributionDto,
  CreateOilDistributionPayload,
  OilSaleDto,
  SeasonMillDto,
  UpsertSeasonMillPayload,
  SeasonCareOverviewDto,
  SeasonFieldPlanDto,
  SeasonHarvestOverviewDto,
  SeasonMillOverviewDto,
  SeasonSalesOverviewDto,
  SeasonWaterOverviewDto,
  UpsertFieldCareLogPayload,
  UpsertHarvestLogPayload,
  UpsertMillBatchPayload,
  UpsertOilSalePayload,
  UpsertWaterLogPayload,
  WaterLogDto
} from '../models/season.models';

@Injectable({ providedIn: 'root' })
export class SeasonsService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/seasons`;

  getSeasons(): Observable<HarvestSeasonDto[]> {
    return this.http.get<HarvestSeasonDto[]>(this.baseUrl);
  }

  createSeason(startYear: number): Observable<HarvestSeasonDto> {
    return this.http.post<HarvestSeasonDto>(this.baseUrl, { startYear });
  }

  getPlanner(seasonId: string, includeWeather = true): Observable<SeasonFieldPlanDto[]> {
    const params = new HttpParams().set('includeWeather', includeWeather);
    return this.http.get<SeasonFieldPlanDto[]>(`${this.baseUrl}/${seasonId}/planner`, { params });
  }

  upsertFieldPlan(
    seasonId: string,
    payload: {
      fieldId: string;
      status: FieldPlanStatus;
      plannedStartDate?: string | null;
      estimatedSacks?: number | null;
      notes?: string | null;
    }
  ): Observable<SeasonFieldPlanDto> {
    return this.http.put<SeasonFieldPlanDto>(`${this.baseUrl}/${seasonId}/planner`, payload);
  }

  reorderPlanner(seasonId: string, orderedPlanIds: string[]): Observable<SeasonFieldPlanDto[]> {
    return this.http.put<SeasonFieldPlanDto[]>(`${this.baseUrl}/${seasonId}/planner/reorder`, {
      orderedPlanIds
    });
  }

  removeFieldPlan(seasonId: string, planId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${seasonId}/planner/${planId}`);
  }

  getHarvestLogs(seasonId: string, fieldId?: string): Observable<SeasonHarvestOverviewDto> {
    let params = new HttpParams();
    if (fieldId) params = params.set('fieldId', fieldId);
    return this.http.get<SeasonHarvestOverviewDto>(`${this.baseUrl}/${seasonId}/harvest-logs`, { params });
  }

  createHarvestLog(seasonId: string, payload: UpsertHarvestLogPayload): Observable<HarvestLogDto> {
    return this.http.post<HarvestLogDto>(`${this.baseUrl}/${seasonId}/harvest-logs`, payload);
  }

  deleteHarvestLog(seasonId: string, logId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${seasonId}/harvest-logs/${logId}`);
  }

  getMillBatches(seasonId: string, fieldId?: string): Observable<SeasonMillOverviewDto> {
    let params = new HttpParams();
    if (fieldId) params = params.set('fieldId', fieldId);
    return this.http.get<SeasonMillOverviewDto>(`${this.baseUrl}/${seasonId}/mill-batches`, { params });
  }

  createMillBatch(seasonId: string, payload: UpsertMillBatchPayload): Observable<MillBatchDto> {
    return this.http.post<MillBatchDto>(`${this.baseUrl}/${seasonId}/mill-batches`, payload);
  }

  deleteMillBatch(seasonId: string, batchId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${seasonId}/mill-batches/${batchId}`);
  }

  getMills(seasonId: string): Observable<SeasonMillDto[]> {
    return this.http.get<SeasonMillDto[]>(`${this.baseUrl}/${seasonId}/mills`);
  }

  createMill(seasonId: string, payload: UpsertSeasonMillPayload): Observable<SeasonMillDto> {
    return this.http.post<SeasonMillDto>(`${this.baseUrl}/${seasonId}/mills`, payload);
  }

  deleteMill(seasonId: string, millId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${seasonId}/mills/${millId}`);
  }

  getCareLogs(seasonId: string, fieldId?: string): Observable<SeasonCareOverviewDto> {
    let params = new HttpParams();
    if (fieldId) params = params.set('fieldId', fieldId);
    return this.http.get<SeasonCareOverviewDto>(`${this.baseUrl}/${seasonId}/care-logs`, { params });
  }

  createCareLog(seasonId: string, payload: UpsertFieldCareLogPayload): Observable<FieldCareLogDto> {
    return this.http.post<FieldCareLogDto>(`${this.baseUrl}/${seasonId}/care-logs`, payload);
  }

  deleteCareLog(seasonId: string, careLogId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${seasonId}/care-logs/${careLogId}`);
  }

  getWaterLogs(seasonId: string, fieldId?: string): Observable<SeasonWaterOverviewDto> {
    let params = new HttpParams();
    if (fieldId) params = params.set('fieldId', fieldId);
    return this.http.get<SeasonWaterOverviewDto>(`${this.baseUrl}/${seasonId}/water-logs`, { params });
  }

  createWaterLog(seasonId: string, payload: UpsertWaterLogPayload): Observable<WaterLogDto> {
    return this.http.post<WaterLogDto>(`${this.baseUrl}/${seasonId}/water-logs`, payload);
  }

  deleteWaterLog(seasonId: string, waterLogId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${seasonId}/water-logs/${waterLogId}`);
  }

  getSales(seasonId: string, fieldId?: string): Observable<SeasonSalesOverviewDto> {
    let params = new HttpParams();
    if (fieldId) params = params.set('fieldId', fieldId);
    return this.http.get<SeasonSalesOverviewDto>(`${this.baseUrl}/${seasonId}/sales`, { params });
  }

  createSale(seasonId: string, payload: UpsertOilSalePayload): Observable<OilSaleDto> {
    return this.http.post<OilSaleDto>(`${this.baseUrl}/${seasonId}/sales`, payload);
  }

  deleteSale(seasonId: string, saleId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${seasonId}/sales/${saleId}`);
  }

  createDistribution(seasonId: string, payload: CreateOilDistributionPayload): Observable<OilDistributionDto> {
    return this.http.post<OilDistributionDto>(`${this.baseUrl}/${seasonId}/distributions`, payload);
  }

  deleteDistribution(seasonId: string, distributionId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${seasonId}/distributions/${distributionId}`);
  }
}
