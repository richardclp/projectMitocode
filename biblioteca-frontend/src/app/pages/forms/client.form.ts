import { inject, Service, Signals } from '@angular/core';
import {
  FormControl,
  FormGroup,
  Validators,
  FormsModule,
  ReactiveFormsModule,
} from '@angular/forms';
import { emptyClient, isInvalid, patchClient, value, resetClient } from './client.form.validations';

@Service({ autoProvided: false })
export class ClientForm {
  readonly emptyClient = emptyClient;
  readonly isInvalid = isInvalid;
  readonly patchClient = patchClient;
  readonly value = value;
  readonly resetClient = resetClient;
}