import { format } from "date-fns";

/** Data de hoje no fuso do aparelho, em aaaa-mm-dd. (toISOString usa UTC e vira o dia seguinte depois das 21h no Brasil.) */
export const todayIso = () => format(new Date(), "yyyy-MM-dd");
