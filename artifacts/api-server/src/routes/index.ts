import { Router, type IRouter } from "express";
import healthRouter from "./health";
import exchangesRouter from "./exchanges";
import marketsRouter from "./markets";

const router: IRouter = Router();

router.use(healthRouter);
router.use(exchangesRouter);
router.use(marketsRouter);

export default router;
