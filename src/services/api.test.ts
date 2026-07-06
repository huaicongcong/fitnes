import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { api, type FoodRecord } from './api'

type FetchArgs = { url: string; init?: RequestInit }

let calls: FetchArgs[] = []

function mockFetchOnce(body: unknown, ok = true, statusText = 'OK') {
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    calls.push({ url, init })
    return Promise.resolve({
      ok,
      statusText,
      json: () => Promise.resolve(body),
    } as Response)
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('api service', () => {
  beforeEach(() => {
    calls = []
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('throws a descriptive error on non-ok responses', async () => {
    mockFetchOnce({}, false, 'Not Found')
    await expect(api.user.get()).rejects.toThrow('API Error: Not Found')
  })

  it('sends JSON content-type header', async () => {
    mockFetchOnce({ weight: 80 })
    await api.user.get()
    expect(calls[0].init?.headers).toMatchObject({
      'Content-Type': 'application/json',
    })
    expect(calls[0].url).toContain('/users/')
  })

  it('user.update posts the payload as JSON', async () => {
    mockFetchOnce({ weight: 80 })
    await api.user.update({ weight: 80 })
    expect(calls[0].init?.method).toBe('POST')
    expect(calls[0].init?.body).toBe(JSON.stringify({ weight: 80 }))
  })

  it('food.getByDate maps backend records to the frontend shape', async () => {
    const backend: FoodRecord[] = [
      {
        id: 7,
        date: '2024-01-01',
        food_name: '鸡蛋',
        calories: 144,
        protein: 13,
        carbs: 1,
        fat: 10,
        meal_type: 'breakfast',
        time: '08:00',
      },
    ]
    mockFetchOnce(backend)
    const result = await api.food.getByDate('2024-01-01')
    expect(calls[0].url).toContain('/food-records/date/2024-01-01')
    expect(result).toEqual([
      {
        id: 7,
        name: '鸡蛋',
        calories: 144,
        protein: 13,
        carbs: 1,
        fat: 10,
        mealType: 'breakfast',
        time: '08:00',
      },
    ])
  })

  it('food.getByDate defaults missing id/time fields', async () => {
    mockFetchOnce([
      {
        date: '2024-01-01',
        food_name: '牛奶',
        calories: 54,
        protein: 3,
        carbs: 4,
        fat: 3,
        meal_type: 'snack',
      },
    ])
    const result = await api.food.getByDate('2024-01-01')
    expect(result[0].id).toBe(0)
    expect(result[0].time).toBe('')
  })

  it('food.getRange groups mapped records by date', async () => {
    mockFetchOnce([
      { id: 1, date: '2024-01-01', food_name: 'a', calories: 1, protein: 0, carbs: 0, fat: 0, meal_type: 'm' },
      { id: 2, date: '2024-01-01', food_name: 'b', calories: 2, protein: 0, carbs: 0, fat: 0, meal_type: 'm' },
      { id: 3, date: '2024-01-02', food_name: 'c', calories: 3, protein: 0, carbs: 0, fat: 0, meal_type: 'm' },
    ])
    const grouped = await api.food.getRange('2024-01-01', '2024-01-02')
    expect(Object.keys(grouped)).toEqual(['2024-01-01', '2024-01-02'])
    expect(grouped['2024-01-01']).toHaveLength(2)
    expect(grouped['2024-01-02']).toHaveLength(1)
    expect(calls[0].url).toContain('start_date=2024-01-01')
    expect(calls[0].url).toContain('end_date=2024-01-02')
  })

  it('food.create converts the frontend record before posting and maps the response', async () => {
    mockFetchOnce({
      id: 99,
      date: '2024-01-01',
      food_name: '苹果',
      calories: 52,
      protein: 0,
      carbs: 14,
      fat: 0,
      meal_type: 'snack',
    })
    const created = await api.food.create({
      id: 0,
      name: '苹果',
      calories: 52,
      protein: 0,
      carbs: 14,
      fat: 0,
      mealType: 'snack',
      time: '',
    })
    const sent = JSON.parse(calls[0].init?.body as string)
    expect(sent.food_name).toBe('苹果')
    expect(sent.meal_type).toBe('snack')
    expect(created.name).toBe('苹果')
    expect(created.id).toBe(99)
  })

  it('exercise.toggleCompleted URL-encodes the exercise name', async () => {
    mockFetchOnce({ exercise_name: '卧 推', completed: 1 })
    await api.exercise.toggleCompleted('2024-01-01', '卧 推')
    expect(calls[0].url).toContain(encodeURIComponent('卧 推'))
    expect(calls[0].init?.method).toBe('POST')
  })

  it('water.toggleHour posts date, hour and default amount', async () => {
    mockFetchOnce({ added: true })
    await api.water.toggleHour('2024-01-01', '10')
    const sent = JSON.parse(calls[0].init?.body as string)
    expect(sent).toEqual({ date: '2024-01-01', hour: '10', amount: 250 })
  })

  it('food.delete issues a DELETE request', async () => {
    mockFetchOnce({})
    await api.food.delete(5)
    expect(calls[0].url).toContain('/food-records/5')
    expect(calls[0].init?.method).toBe('DELETE')
  })
})
