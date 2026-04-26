import { registerDecorator, ValidationOptions, ValidationArguments } from 'class-validator';
import { isIanaTimezone } from '../utils/is-iana-timezone.util';

export function IsIanaTimezone(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isIanaTimezone',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          return typeof value === 'string' && isIanaTimezone(value);
        },
        defaultMessage(args: ValidationArguments) {
          return `${args.property} must be a valid IANA timezone identifier (e.g. Europe/Madrid)`;
        },
      },
    });
  };
}
