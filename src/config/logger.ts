// For JavaScript
import { createLogger, format, transports } from 'winston'

const logger = createLogger({
  level: 'info',
  format: format.combine(
    format.timestamp(),
    format.printf(({ timestamp, level, message, ...meta }) =>
      `${timestamp} [${level.toUpperCase()}]: ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`)
  ),
  transports: [
    new transports.Console(),
    // Optionally add file transport:
    // new transports.File({ filename: 'scraper.log' })
  ]
});

export default logger;
