import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { Category } from '../model/category';

@Service()
export class CategoryService {
  readonly url: string = `${environment.HOST}/v1/categories`;
  private readonly http = inject(HttpClient);

  findAll() {
    return this.http.get<Category[]>(this.url);
  }
}
