export enum HandlerType {
  SEND_EMAIL = 'SEND_EMAIL',
  HTTP_REQUEST = 'HTTP_REQUEST',
  LOG = 'LOG', // handy for testing the scheduler before real handlers exist
}
