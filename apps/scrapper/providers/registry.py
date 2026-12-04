from providers.generic import PROVIDER as GENERIC_PROVIDER

from .app_store import PROVIDER as APP_STORE
from .apple_music import PROVIDER as APPLE_MUSIC
from .behance import PROVIDER as BEHANCE
from .buy_me_a_coffee import PROVIDER as BUY_ME_A_COFFEE
from .chzzk import PROVIDER as CHZZK
from .discord import PROVIDER as DISCORD
from .dribbble import PROVIDER as DRIBBBLE
from .facebook import PROVIDER as FACEBOOK
from .figma import PROVIDER as FIGMA
from .ghost import PROVIDER as GHOST
from .github import PROVIDER as GITHUB
from .google_play import PROVIDER as GOOGLE_PLAY
from .gumroad import PROVIDER as GUMROAD
from .hashnode import PROVIDER as HASHNODE
from .instagram import PROVIDER as INSTAGRAM
from .kofi import PROVIDER as KO_FI
from .linkedin import PROVIDER as LINKEDIN
from .medium import PROVIDER as MEDIUM
from .note import PROVIDER as NOTE
from .patreon import PROVIDER as PATREON
from .pinterest import PROVIDER as PINTEREST
from .product_hunt import PROVIDER as PRODUCT_HUNT
from .reddit import PROVIDER as REDDIT
from .rss import PROVIDER as RSS
from .soop import PROVIDER as SOOP
from .soundcloud import PROVIDER as SOUNDCLOUD
from .spotify import PROVIDER as SPOTIFY
from .substack import PROVIDER as SUBSTACK
from .threads import PROVIDER as THREADS
from .tiktok import PROVIDER as TIKTOK
from .twitch import PROVIDER as TWITCH
from .x import PROVIDER as X
from .youtube import PROVIDER as YOUTUBE
from .youtube_music import PROVIDER as YOUTUBE_MUSIC

PROVIDERS = (
    APPLE_MUSIC,
    APP_STORE,
    BEHANCE,
    BUY_ME_A_COFFEE,
    CHZZK,
    DISCORD,
    DRIBBBLE,
    FACEBOOK,
    FIGMA,
    GITHUB,
    GOOGLE_PLAY,
    GUMROAD,
    HASHNODE,
    GHOST,
    INSTAGRAM,
    KO_FI,
    LINKEDIN,
    MEDIUM,
    NOTE,
    PATREON,
    PINTEREST,
    PRODUCT_HUNT,
    REDDIT,
    RSS,
    SOUNDCLOUD,
    SOOP,
    SPOTIFY,
    SUBSTACK,
    THREADS,
    TIKTOK,
    TWITCH,
    X,
    YOUTUBE,
    YOUTUBE_MUSIC,
)

__all__ = ["GENERIC_PROVIDER", "PROVIDERS"]
