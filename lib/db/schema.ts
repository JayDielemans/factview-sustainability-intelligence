import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

// //[Table example]
// export const table_name = pgTable("", {
//     id: serial("id").primaryKey(),
//     createdAt: timestamp("created_at").defaultNow().notNull()
// });