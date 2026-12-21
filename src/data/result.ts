/** What a data hook returns: the data can only be read when there is some. */
export type Result<T> =
  { status: 'loading' } | { status: 'error' } | { status: 'success'; data: T };
