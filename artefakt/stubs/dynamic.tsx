/* eslint-disable @typescript-eslint/no-explicit-any */
import { lazy, type ComponentType } from "react"; export default (f: () => Promise<{ default: ComponentType<any> }>) => lazy(f);
