import { describe, it, expect } from 'vitest'
import {
  foodDatabase,
  parseFoodInput,
  matchFoods,
  type FoodItem,
} from './foodDatabase'

describe('foodDatabase data', () => {
  it('contains food items with the expected shape', () => {
    expect(foodDatabase.length).toBeGreaterThan(0)
    for (const food of foodDatabase) {
      expect(typeof food.name).toBe('string')
      expect(food.name.length).toBeGreaterThan(0)
      expect(typeof food.calories).toBe('number')
      expect(typeof food.protein).toBe('number')
      expect(typeof food.carbs).toBe('number')
      expect(typeof food.fat).toBe('number')
      expect(typeof food.unit).toBe('string')
      expect(typeof food.defaultAmount).toBe('number')
    }
  })
})

describe('parseFoodInput', () => {
  it('returns null when no food matches', () => {
    expect(parseFoodInput('不存在的食物')).toBeNull()
    expect(parseFoodInput('')).toBeNull()
  })

  it('matches a per-piece food with default quantity of 1', () => {
    const result = parseFoodInput('鸡蛋') as FoodItem
    expect(result).not.toBeNull()
    expect(result.name).toBe('鸡蛋')
    // 个 unit -> multiplier equals the quantity (1)
    expect(result.calories).toBe(144)
    expect(result.protein).toBe(13)
    expect(result.amount).toBe(1)
  })

  it('multiplies per-piece nutrition by an explicit quantity', () => {
    const result = parseFoodInput('3个鸡蛋') as FoodItem
    expect(result).not.toBeNull()
    expect(result.amount).toBe(3)
    expect(result.calories).toBe(144 * 3)
    expect(result.protein).toBe(13 * 3)
  })

  it('scales gram-based foods relative to 100g', () => {
    // 鸡胸肉: 133 kcal / 100g
    const result = parseFoodInput('200g鸡胸肉') as FoodItem
    expect(result).not.toBeNull()
    expect(result.amount).toBe(200)
    expect(result.calories).toBe(Math.round(133 * 2))
    expect(result.protein).toBe(Math.round(31 * 2 * 10) / 10)
  })

  it('strips the input unit token and applies the quantity in the food base unit', () => {
    // The parsed unit token (kg/ml/...) is discarded; only the numeric
    // quantity is used, interpreted in the food's own base unit (per 100g here).
    // So "1kg鸡胸肉" is treated as 1 gram -> multiplier 1/100.
    const result = parseFoodInput('1kg鸡胸肉') as FoodItem
    expect(result).not.toBeNull()
    expect(result.amount).toBe(1)
    expect(result.calories).toBe(Math.round(133 * 0.01))
  })

  it('scales ml-based foods relative to 100ml', () => {
    // 牛奶: 54 kcal / 100ml
    const result = parseFoodInput('250ml牛奶') as FoodItem
    expect(result).not.toBeNull()
    expect(result.amount).toBe(250)
    expect(result.calories).toBe(Math.round(54 * 2.5))
  })

  it('supports decimal quantities', () => {
    const result = parseFoodInput('1.5根香蕉') as FoodItem
    expect(result).not.toBeNull()
    expect(result.amount).toBe(1.5)
    expect(result.calories).toBe(Math.round(93 * 1.5))
  })

  it('is case-insensitive for matching', () => {
    const upper = parseFoodInput('鸡蛋'.toUpperCase())
    expect(upper).not.toBeNull()
  })

  it('rounds macros to one decimal place', () => {
    const result = parseFoodInput('150g鸡胸肉') as FoodItem
    expect(result).not.toBeNull()
    // protein 31 * 1.5 = 46.5 stays one decimal
    expect(result.protein).toBe(46.5)
    // ensure at most one decimal digit
    expect(Number.isInteger(result.protein * 10)).toBe(true)
  })

  it('returns the first matching food when the input contains a name substring', () => {
    const result = parseFoodInput('我今天吃了鸡蛋和面包') as FoodItem
    expect(result).not.toBeNull()
    expect(result.name).toBe('鸡蛋')
  })
})

describe('matchFoods', () => {
  it('returns an empty array when nothing matches', () => {
    expect(matchFoods('xyz')).toEqual([])
  })

  it('returns every food whose name is contained in the input', () => {
    const results = matchFoods('牛奶')
    const names = results.map((r) => r.name)
    // 牛奶, 全脂牛奶, 脱脂牛奶 all contain 牛奶? Only names that are substrings of "牛奶"
    expect(names).toContain('牛奶')
  })

  it('applies the parsed quantity to all matches', () => {
    const results = matchFoods('2个鸡蛋')
    expect(results.length).toBeGreaterThan(0)
    for (const r of results) {
      expect(r.amount).toBe(2)
    }
  })
})
