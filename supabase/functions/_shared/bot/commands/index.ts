import { CategoriesCommand } from './categories.command.ts'
import { CommandRegistry } from './command.registry.ts'
import { HelpCommand } from './help.command.ts'
import { LinkCommand } from './link.command.ts'
import { MoreCommand } from './more.command.ts'
import { NewCategoryCommand } from './new-category.command.ts'
import { StartCommand } from './start.command.ts'
import { UnlinkCommand } from './unlink.command.ts'
import { UseCommand } from './use.command.ts'
import { ViewCommand } from './view.command.ts'

/**
 * Registers all default PinBox bot commands.
 * Adding a new command is as simple as creating a BotCommand class and adding it here.
 */
export function createDefaultCommandRegistry(): CommandRegistry {
  return new CommandRegistry().registerAll([
    new StartCommand(),
    new LinkCommand(),
    new CategoriesCommand(),
    new UseCommand(),
    new ViewCommand(),
    new MoreCommand(),
    new NewCategoryCommand(),
    new UnlinkCommand(),
    new HelpCommand(),
  ])
}
