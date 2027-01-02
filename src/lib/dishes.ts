// 라면 말고 국물 음식. 나트륨은 식약처 식품영양성분 DB, 국물 몫은 국물음식 조사의 낮은 쪽 값이다.
import data from "../../data/dishes.json" with { type: "json" };

export interface Dish { id: string; name: string; grams: number; unit: string; per100: number; sodiumMg: number; share: number; kind: string; url: string }

export const DISHES: Dish[] = data.items;
export const SHARE_SOURCE = data.shareSource;
export const GUKBAP = data.gukbap;
export const findDish = (id: string) => DISHES.find((d) => d.id === id);
/** 그릇에 든 국물의 어림(mL). 한 숟갈의 나트륨이 100g당 값과 같아지게 잡는다 */
export const brothMl = (d: Dish) => Math.round(d.grams * d.share);
