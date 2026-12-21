# One credit, eight retries

[日本語で読む](#再送しても受付は1件)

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

## 再送しても受付は1件

画像の作成依頼を受け付けた直後に通信が切れ、利用者の画面には受付番号が届きません。ここで再送ボタンを押したら、利用枠はもう一度減るでしょうか。

[通信が切れた場合のテスト](retry_demo.py#L68-L84)では、初回の応答を捨て、同じ依頼を8回同時に送り直します。返ってくる受付番号はすべて同じです。データベースを開き直しても、依頼は1件、利用枠の消費も1回です。完了通知が2回来ても結果は変わらず、後から別の画像で上書きしようとすると拒否されます。

ポイントは、送信前に依頼ごとの識別子を決め、再送時に同じものを使うことです。例えば予約受付なら、同じ予約の通知が2回届いた場合と、同じ人が別の日にもう1件予約した場合を区別できます。氏名だけで重複を判定すると、後者まで消してしまいます。

**確認方法**　Python 3.10以上で `python retry_demo.py` を実行します。追加のサービスや実データは不要です。5件すべてに成功すると末尾に `OK` と表示されます。

**検証範囲**　SQLite上での受付、利用枠の更新、結果の保存までを検証しています。画像は1ピクセルのテストデータです。実際の決済、外部サービスへの送信、予約システムとの接続は含みません。
