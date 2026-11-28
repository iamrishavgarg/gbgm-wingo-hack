.class public final Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;
.super Ljava/lang/Object;


# static fields
.field public static v:Ljava/lang/String;

.field public static final yptw:Ljava/lang/String;


# instance fields
.field public final A:I

.field public final Ggw:Ljava/lang/String;

.field public final Gzj:Z

.field public final JDby:Ljava/lang/String;

.field public final d:Z

.field public final gnBJc:Z

.field public final i:I

.field public final p:Z

.field public final qofaA:Z

.field public final xrBF:Z


# direct methods
.method static constructor <clinit>()V
    .locals 9

    invoke-static {}, Ljava/util/UUID;->randomUUID()Ljava/util/UUID;

    move-result-object v0

    invoke-virtual {v0}, Ljava/util/UUID;->getMostSignificantBits()J

    move-result-wide v1

    invoke-virtual {v0}, Ljava/util/UUID;->getLeastSignificantBits()J

    move-result-wide v3

    invoke-static {}, Ljava/lang/System;->currentTimeMillis()J

    move-result-wide v5

    const/16 v0, 0x10

    shl-long/2addr v5, v0

    const-wide/32 v7, 0xffff

    and-long/2addr v1, v7

    or-long/2addr v1, v5

    new-instance v0, Ljava/util/UUID;

    invoke-direct {v0, v1, v2, v3, v4}, Ljava/util/UUID;-><init>(JJ)V

    invoke-virtual {v0}, Ljava/util/UUID;->toString()Ljava/lang/String;

    move-result-object v0

    sput-object v0, Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;->yptw:Ljava/lang/String;

    return-void
.end method

.method private constructor <init>(Ljava/lang/String;Ljava/lang/String;I)V
    .locals 1

    .prologue
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    sget-object p1, Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;->yptw:Ljava/lang/String;

    iput-object p1, p0, Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;->Ggw:Ljava/lang/String;

    iput-object p2, p0, Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;->JDby:Ljava/lang/String;

    iput p3, p0, Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;->A:I

    and-int/lit8 p1, p3, 0x1

    const/4 p2, 0x0

    const/4 v0, 0x1

    if-eqz p1, :cond_0

    const/4 p1, 0x1

    goto :goto_0

    :cond_0
    const/4 p1, 0x0

    :goto_0
    iput-boolean p1, p0, Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;->gnBJc:Z

    and-int/lit8 p1, p3, 0x2

    if-eqz p1, :cond_1

    const/4 p1, 0x1

    goto :goto_1

    :cond_1
    const/4 p1, 0x0

    :goto_1
    iput-boolean p1, p0, Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;->Gzj:Z

    and-int/lit8 p1, p3, 0x4

    if-eqz p1, :cond_2

    const/4 p1, 0x1

    goto :goto_2

    :cond_2
    const/4 p1, 0x0

    :goto_2
    iput-boolean p1, p0, Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;->p:Z

    and-int/lit8 p1, p3, 0x8

    if-eqz p1, :cond_3

    const/4 p1, 0x1

    goto :goto_3

    :cond_3
    const/4 p1, 0x0

    :goto_3
    iput-boolean p1, p0, Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;->d:Z

    and-int/lit8 p1, p3, 0x10

    if-eqz p1, :cond_4

    const/4 p1, 0x1

    goto :goto_4

    :cond_4
    const/4 p1, 0x0

    :goto_4
    iput-boolean p1, p0, Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;->xrBF:Z

    and-int/lit8 p1, p3, 0x20

    if-eqz p1, :cond_5

    const/4 p2, 0x1

    :cond_5
    iput-boolean p2, p0, Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;->qofaA:Z

    const/4 p1, 0x2

    iput p1, p0, Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;->i:I

    return-void
.end method

.method public static AvkuF(Ljava/lang/String;)V
    .locals 0

    return-void
.end method

.method public static native FqJDHrtC()Lcom/yadav/m2/ProtectedSketchApplication$MainActivity$1CustomAudioPlayer$2;
.end method
