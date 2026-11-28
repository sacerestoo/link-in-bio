from providers.base import ProviderDefinition

from .targets.post import TARGET as POST
from .targets.profile import TARGET as PROFILE
from .targets.publication import TARGET as PUBLICATION

PROVIDER = ProviderDefinition(provider="hashnode", targets=(PROFILE, PUBLICATION, POST))
