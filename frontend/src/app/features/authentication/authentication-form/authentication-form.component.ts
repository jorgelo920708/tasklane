import { ChangeDetectionStrategy, Component, Inject } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { dependencyNames } from '../../../core/di/dependency-names';
import { AuthenticationFacade } from '../authentication.facade';
import { TranslatePipe } from '../../../shared/pipes/translate.pipe';

@Component({
  selector: 'app-authentication-form',
  imports: [AsyncPipe, ReactiveFormsModule, RouterLink, TranslatePipe],
  templateUrl: './authentication-form.component.html',
  styleUrl: './authentication-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthenticationFormComponent {
  readonly register = this.route.snapshot.data['register'] === true;
  readonly authenticationViewModel$ = this.authenticationFacade.authenticationViewModel$;
  readonly form = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: this.register ? [Validators.required, Validators.maxLength(100)] : [],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email, Validators.maxLength(254)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.minLength(this.register ? 12 : 1),
        Validators.maxLength(128),
      ],
    }),
  });
  constructor(
    @Inject(dependencyNames.authenticationFacade)
    private readonly authenticationFacade: AuthenticationFacade,
    @Inject(ActivatedRoute) private readonly route: ActivatedRoute,
  ) {}
  submit() {
    this.form.markAllAsTouched();
    if (this.form.valid) this.authenticationFacade.submit(this.form.getRawValue(), this.register);
  }
}
