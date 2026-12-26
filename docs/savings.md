# Savings goals

Phase 6 adds independent savings goals. Goals track money set aside toward a target. They do not deduct from accounts or change budget calculations. Account transfers will be considered in a later phase.

## Storage

`savings_goals`:

- `user_id`
- `name`
- `description`
- `target_amount` as `DECIMAL(15,2)`
- `current_amount` as `DECIMAL(15,2)`
- `target_date`
- `status` (`active` or `completed`)

`savings_contributions`:

- `savings_goal_id`
- `amount` as `DECIMAL(15,2)`
- `contribution_date`
- `note`

Contribution history is the source of truth. `current_amount` is recalculated from contributions after every add or delete. Monetary columns use `DECIMAL(15,2)` to match the rest of the finance schema.

## Rules

- Target and contribution amounts must be greater than zero.
- A contribution cannot exceed the remaining target.
- Completed goals cannot receive contributions until reopened.
- If a contribution is deleted and the saved amount falls below the target, the goal returns to `active`.
- Target amount cannot be reduced below the amount already saved.
- Progress percentage is capped at 100%.
- Deleting a goal also deletes its contributions.

## Endpoints

All routes require a Sanctum session and are scoped to the authenticated user.

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/v1/savings-goals` | List goals |
| POST | `/api/v1/savings-goals` | Create a goal |
| GET | `/api/v1/savings-goals/{goal}` | View a goal and contribution history |
| PUT | `/api/v1/savings-goals/{goal}` | Update a goal |
| DELETE | `/api/v1/savings-goals/{goal}` | Delete a goal and its contributions |
| PATCH | `/api/v1/savings-goals/{goal}/reopen` | Reopen a completed goal |
| GET | `/api/v1/savings-goals/{goal}/contributions` | Contribution history |
| POST | `/api/v1/savings-goals/{goal}/contributions` | Add a contribution |
| GET | `/api/v1/savings-goals/{goal}/contributions/{contribution}` | View one contribution |
| DELETE | `/api/v1/savings-goals/{goal}/contributions/{contribution}` | Delete a contribution |

## Frontend

`/savings` lists goals, summary cards, and the create or edit form. `/savings/:id` shows progress, contribution history, and contribution, reopen, and delete actions.
