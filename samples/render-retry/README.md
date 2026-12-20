# One credit, eight retries

A render is accepted but the browser never gets the response. Does pressing Retry spend another credit?

Run [retry_demo.py](retry_demo.py) with Python 3.10 or newer. The five tests use disposable SQLite databases, synthetic output and no external services.

```sh
python retry_demo.py
```

| Failure injected | Expected outcome |
| --- | --- |
| Drop the reply, retry eight times, deliver a completion twice | One local job and one debit. Reopening the database returns the same image bytes. Conflicting output is refused. |
| Start eight submissions together with the same key | All eight callers get the same job ID. |
| Reuse a key across two accounts or change the scene | Different accounts stay separate. Changing the scene within the same request is rejected. |
| Race eight distinct requests for the last credit | One succeeds and seven are declined. |
| Fail to insert a job after debiting | The debit rolls back. The next valid request can spend the credit. |

## Where the guarantee ends

The client must persist a key before submitting and reuse it on retry. A new render gets a fresh key. SQLite serializes the short write transactions. The job insert and debit commit together. A lock timeout should be retried with the original key.

The demo uses a one-pixel PPM as output. It tests local queue admission and stored results. It does not exercise browser storage, real billing or GPU execution. A production worker that crashes after provider acceptance needs provider-side idempotency or reconciliation before re-dispatch. Callbacks need authentication and downloads must check account ownership.
