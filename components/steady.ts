import { unstable_rethrow } from 'next/navigation'

/** A form whose connection breaks keeps what was typed and says so, instead of giving way to an error page. */
export const steady = <S,>(action: (state: S, form: FormData) => Promise<S>, lost: (form: FormData) => S) =>
  async (state: S, form: FormData): Promise<S> => {
    try {
      return await action(state, form)
    } catch (error) {
      // A redirect travels as an error too.
      unstable_rethrow(error)
      return lost(form)
    }
  }

export const LOST = 'Not sent. Check the internet and try again'
/** What was typed, without the fields named. */
export const typedIn = (form: FormData, ...secret: string[]): Record<string, string> =>
  Object.fromEntries([...form].filter(([key]) => !key.startsWith('$') && !secret.includes(key)).map(([key, value]) => [key, String(value)]))
